# AutoCommit VS Code Extension

AutoCommit is a VS Code extension that automates your commit workflow by generating commit messages and PR descriptions for you. Whether you want to speed up repetitive commits or maintain consistency in commit history, AutoCommit makes it effortless.

## ✅ Key Features

- **One-Time Setup:** Set your default commit message when you install the extension.
- **Preset Options:** Choose from 5 built-in professional messages:
	- Update code changes
	- Apply latest modifications
	- Implement recent updates
	- Adjust structure and improve code clarity
	- Format code for consistency
- **Custom Messages:** Prefer your own style? Add your personal default message anytime.
- **PR Automation for GitHub:** If your repository is connected, AutoCommit can also generate PR titles and descriptions automatically after every commit.
- **Quick Commands:** Change your commit message or create PRs with a single command from the palette.

## ✅ Why Use AutoCommit?

- **Save Time:** No more typing repetitive messages.
- **Consistency:** Keep commit history clean and standardized.
- **Focus on Code:** Let the tool handle the Git chores while you build.

## Usage

1. Install AutoCommit from the VS Code Marketplace.
2. On first use, set your default commit message (or pick from the provided list).
3. Make code changes and commit—your message is auto-filled.
4. If your repo is on GitHub, PRs are created/updated automatically after each commit.
5. Use the command palette to change your commit message or manually trigger PR creation.

## Requirements

- Visual Studio Code v1.80.0 or higher
- Git extension enabled
- For PR automation: a GitHub remote and permission to create/update PRs

## Future Enhancements

- AI-based commit message suggestions based on code changes.
- Rich integration with GitHub PR API (no CLI required).
- Status bar widget for quick toggles and commit status.

## Extension Settings

This extension does not add custom settings yet. All configuration is handled via the command palette and quick pick dialogs.

## Known Issues

- PR automation only works for GitHub repositories.
- Default PR base branch is set to `main` (customization coming soon).
- Only the first remote is checked for GitHub connection.

## Release Notes

### 1.0.0
- Initial release: commit message automation, PR creation/update for GitHub, user message selection.

---

## Contributing

Pull requests and suggestions are welcome! Please open issues for bugs or feature requests.

## License

MIT

---

**Perfect for developers who want to simplify Git workflows without losing control. Enjoy automated commits and PRs with AutoCommit!**
