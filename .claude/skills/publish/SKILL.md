---
name: publish
description: Publish a reviewed Real vs. Rhetoric branch to the live site (realvsrhetoric.com) by merging it into main. Use only when the user types /publish or explicitly says to publish; approving a page is not a request to publish. Optional argument: the branch name.
---

# Publish to realvsrhetoric.com

`main` is production. This skill is the only way changes reach it. Follow the steps in order and stop if any check fails.

## 1. Pick the branch
- Use the branch in the arguments; otherwise the current branch.
- If that is `main`, list the unpublished branches (`git branch --no-merged main`, plus remote ones from `git branch -r --no-merged origin/main`) and ask which to publish. Never publish from `main` itself.

## 2. Make sure it's ready
- `git fetch origin`. If the working tree has uncommitted changes, show them and ask whether they belong in this publish. Commit them on the branch only if the user says yes.
- Show what will go live: `git log --oneline main..<branch>` and `git diff --stat main...<branch>`. If there are no commits, say there's nothing to publish and stop.
- Run the page checks on the changed HTML files:
  - no `<style>` blocks in `index.html`, `topics/` or `templates/`;
  - no hex colours (`#abc`, `#aabbcc`) in those files;
  - every `topics/<slug>/` folder has a card linking to it in `index.html`.
  If a check fails, report it and stop.
- If the changed pages weren't reviewed in the local preview during this session, say so and ask whether to publish anyway.

## 3. Merge and push
```
git checkout main
git pull --ff-only origin main
git merge --no-ff <branch> -m "Publish: <one-line summary of the change>"
git push origin main
```
If the merge conflicts, abort it (`git merge --abort`), go back to the branch, and tell the user. Don't resolve conflicts on `main`.

## 4. Confirm it's live
- Wait for the Pages build: poll `gh api repos/dbrown0330z/realvsrhetoric/pages/builds/latest --jq .status` until it is `built` (or `errored`), with an until-loop rather than a bare sleep.
- Check each changed page returns 200 at its https://realvsrhetoric.com/ URL, and that the homepage still does.

## 5. Clean up and report
- Delete the branch: `git branch -d <branch>` and `git push origin --delete <branch>` (skip the remote delete if it was never pushed).
- Tell the user what went live, with links to the changed pages. If the build errored or a page didn't load, say so plainly with the output.
