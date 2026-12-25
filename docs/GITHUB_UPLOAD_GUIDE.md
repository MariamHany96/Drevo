# Upload to GitHub

Use a **new, private** repository. The old one keeps old keys in its history.

1. Unzip the project and open a terminal in its folder.
2. On github.com choose **New repository**, select **Private**, and add no README, licence or .gitignore.
3. Run, with your own address:

```bash
git init -b main
git add .
git status          # .env, node_modules, dist and .data must NOT be listed
git commit -m "Drevo 2.0"
git remote add origin https://github.com/YOUR-NAME/drevo.git
git push -u origin main
```

4. Open the **Actions** tab. The checks start on their own and should turn green in a few minutes. This is their first run on GitHub, so if one fails, read its log first.
5. In **Settings → Code security** turn on Dependabot alerts and secret scanning if your plan has it. In **Settings → Branches** require the checks before merging into `main`.

Do not upload with the website's drag and drop: it skips files that start with a dot and has a file limit.
Keep keys in your host's secret store, never in the repository.
