// Use require for node-fetch for compatibility
const fetch = require('node-fetch');
// Helper to check if a remote is a GitHub repo
function isGitHubRepo(remoteUrl: string): boolean {
	return /github\.com[:/]/i.test(remoteUrl);
}

// Helper to parse owner/repo from remote URL
function parseGitHubRepo(remoteUrl: string): { owner: string, repo: string } | null {
	const match = remoteUrl.match(/github\.com[/:]([^/]+)\/([^/.]+)(\.git)?/i);
	if (match) {
		return { owner: match[1], repo: match[2] };
	}
	return null;
}

// Command to create or update a PR
async function createOrUpdatePR(context: vscode.ExtensionContext) {
	const gitExtension = vscode.extensions.getExtension('vscode.git')?.exports;
	if (!gitExtension) {
		vscode.window.showWarningMessage('Git extension not found.');
		return;
	}
	const git = gitExtension.getAPI(1);
	const repo = git.repositories[0];
	if (!repo) {
		vscode.window.showWarningMessage('No Git repository found.');
		return;
	}
	type Remote = { fetchUrl?: string; pushUrl?: string; name?: string };
	const remotes: Remote[] = repo.state.remotes;
	const githubRemote = remotes.find((r: Remote) => isGitHubRepo(r.fetchUrl || r.pushUrl || ''));
	if (!githubRemote) {
		vscode.window.showWarningMessage('No GitHub remote found.');
		return;
	}
	const remoteUrl = githubRemote.fetchUrl || githubRemote.pushUrl || '';
	const repoInfo = parseGitHubRepo(remoteUrl);
	if (!repoInfo) {
		vscode.window.showWarningMessage('Could not parse GitHub repo info.');
		return;
	}

	// Authenticate with GitHub
	let session: vscode.AuthenticationSession | undefined;
	try {
		session = await vscode.authentication.getSession('github', ['repo'], { createIfNone: true });
	} catch (err) {
		vscode.window.showErrorMessage('GitHub authentication failed.');
		return;
	}
	if (!session) {
		vscode.window.showErrorMessage('No GitHub session available.');
		return;
	}

	// Get current branch
	const branch = repo.state.HEAD?.name;
	if (!branch) {
		vscode.window.showWarningMessage('No branch detected.');
		return;
	}

	// Get commit message for PR title/description
	const commitMsg = context.globalState.get('selectedCommitMessage', DEFAULT_MESSAGES[0]);

	// Check for existing PRs for this branch
	const prApi = `https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}/pulls?head=${repoInfo.owner}:${branch}`;
	const prs = await fetch(prApi, {
		headers: { Authorization: `token ${session.accessToken}` }
	}).then((res: any) => res.json());

	if (prs && Array.isArray(prs) && prs.length > 0) {
		// Update the first PR
		const pr = prs[0];
		const updateApi = `https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}/pulls/${pr.number}`;
		await fetch(updateApi, {
			method: 'PATCH',
			headers: {
				Authorization: `token ${session.accessToken}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				title: commitMsg,
				body: commitMsg
			})
		});
		vscode.window.showInformationMessage(`Updated PR #${pr.number} with auto message.`);
	} else {
		// Create a new PR
		const base = 'main'; // You may want to detect the default branch
		const createApi = `https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}/pulls`;
		await fetch(createApi, {
			method: 'POST',
			headers: {
				Authorization: `token ${session.accessToken}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				title: commitMsg,
				head: branch,
				base,
				body: commitMsg
			})
		});
		vscode.window.showInformationMessage('Created new PR with auto message.');
	}
}
// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed

const DEFAULT_MESSAGES = [
	'Update code changes',
	'Apply latest modifications',
	'Implement recent updates',
	'Adjust structure and improve code clarity',
	'Format code for consistency'
];

async function promptForCommitMessage(context: vscode.ExtensionContext) {
	let storedMessages: string[] = context.globalState.get('commitMessages', []);
	if (!storedMessages || storedMessages.length === 0) {
		storedMessages = [...DEFAULT_MESSAGES];
		await context.globalState.update('commitMessages', storedMessages);
	}

	const options = [
		...storedMessages,
		'Set a custom commit message...'
	];
	const selection = await vscode.window.showQuickPick(options, {
		placeHolder: 'Choose a default commit message or set your own',
		ignoreFocusOut: true
	});
	if (!selection) {
		return;
	}
	let commitMessage = selection;
	if (selection === 'Set a custom commit message...') {
		const custom = await vscode.window.showInputBox({
			prompt: 'Enter your custom commit message',
			ignoreFocusOut: true
		});
		if (custom) {
			commitMessage = custom;
			// Store custom message for future use
			if (!storedMessages.includes(custom)) {
				storedMessages.unshift(custom);
				// Keep only the latest 10 messages
				await context.globalState.update('commitMessages', storedMessages.slice(0, 10));
			}
		} else {
			return;
		}
	}
	await context.globalState.update('selectedCommitMessage', commitMessage);
	vscode.window.showInformationMessage(`Default commit message set: ${commitMessage}`);
}

export async function activate(context: vscode.ExtensionContext) {
	console.log('Congratulations, your extension "codeaashu" is now active!');

	// Prompt user to set or choose a commit message on first activation
	if (!context.globalState.get('selectedCommitMessage')) {
		promptForCommitMessage(context);
	}

	// Command to let user change commit message later
	const setCommitMsgCmd = vscode.commands.registerCommand('codeaashu.setCommitMessage', () => {
		promptForCommitMessage(context);
	});
	context.subscriptions.push(setCommitMsgCmd);

	// Command to create or update PR
	const prCmd = vscode.commands.registerCommand('codeaashu.createOrUpdatePR', () => {
		createOrUpdatePR(context);
	});
	context.subscriptions.push(prCmd);

	// Access the built-in Git extension
	const gitExtension = vscode.extensions.getExtension('vscode.git')?.exports;
	if (!gitExtension) {
		vscode.window.showWarningMessage('Git extension not found. Auto commit message will not work.');
		return;
	}
	const git = gitExtension.getAPI(1);
	if (!git) {
		vscode.window.showWarningMessage('Git API not available.');
		return;
	}

	// Listen for commit events and set commit message automatically
	type Repository = {
		inputBox: {
			value: string;
			onDidChange: (listener: () => void) => void;
		};
	};

	(git.repositories as Repository[]).forEach((repo: Repository) => {
		repo.inputBox.onDidChange(() => {
			const selectedMsg = context.globalState.get('selectedCommitMessage', DEFAULT_MESSAGES[0]);
			if (repo.inputBox.value.trim() === '') {
				repo.inputBox.value = selectedMsg;
			}
		});
		// Listen for commit events and trigger PR creation/update
		if ((repo as any).state && (repo as any).state.onDidRunGitStatus) {
			(repo as any).state.onDidRunGitStatus(() => {
				// After a commit, try to create/update PR
				createOrUpdatePR(context);
			});
		}
	});

	git.onDidOpenRepository((repo: Repository) => {
		repo.inputBox.onDidChange(() => {
			const selectedMsg = context.globalState.get('selectedCommitMessage', DEFAULT_MESSAGES[0]);
			if (repo.inputBox.value.trim() === '') {
				repo.inputBox.value = selectedMsg;
			}
		});
		// Listen for commit events and trigger PR creation/update
		if ((repo as any).state && (repo as any).state.onDidRunGitStatus) {
			(repo as any).state.onDidRunGitStatus(() => {
				createOrUpdatePR(context);
			});
		}
	});
}

// This method is called when your extension is deactivated
export function deactivate() {}
