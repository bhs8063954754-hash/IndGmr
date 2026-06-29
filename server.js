const express = require('express');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());
app.use(express.static('.'));

const TIMEOUT = 5000; // 5 seconds
const tempDir = '/tmp/code-runner';

if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
}

app.post('/api/execute', async (req, res) => {
    const { code, language } = req.body;
    
    if (!code || !language) {
        return res.json({ success: false, error: 'Code and language required' });
    }

    try {
        const result = await executeCode(code, language);
        res.json(result);
    } catch (err) {
        res.json({ success: false, error: err.message });
    }
});

async function executeCode(code, language) {
    const id = uuidv4();
    const tempFile = path.join(tempDir, `${id}.${getExtension(language)}`);

    // Write code to file
    fs.writeFileSync(tempFile, code);

    return new Promise((resolve) => {
        let output = '';
        let errorOutput = '';

        const { command, args } = getCommand(language, tempFile);
        
        const child = spawn(command, args, {
            timeout: TIMEOUT,
            stdio: ['pipe', 'pipe', 'pipe']
        });

        child.stdout.on('data', (data) => {
            output += data.toString();
        });

        child.stderr.on('data', (data) => {
            errorOutput += data.toString();
        });

        child.on('error', (err) => {
            cleanup(tempFile);
            resolve({ success: false, error: `Failed to execute: ${err.message}` });
        });

        child.on('close', (code) => {
            cleanup(tempFile);
            if (code === 0) {
                resolve({ success: true, output: output || '(Executed successfully)' });
            } else {
                resolve({ success: false, error: errorOutput || `Exit code: ${code}` });
            }
        });

        setTimeout(() => {
            child.kill();
            cleanup(tempFile);
            resolve({ success: false, error: 'Execution timeout (5 seconds limit)' });
        }, TIMEOUT);
    });
}

function getExtension(language) {
    const extensions = {
        'python': 'py',
        'javascript': 'js',
        'cpp': 'cpp',
        'java': 'java',
        'c': 'c',
        'go': 'go',
        'rust': 'rs',
        'php': 'php',
        'ruby': 'rb',
        'bash': 'sh'
    };
    return extensions[language] || 'txt';
}

function getCommand(language, filePath) {
    const commands = {
        'python': { command: 'python3', args: [filePath] },
        'javascript': { command: 'node', args: [filePath] },
        'cpp': { command: 'sh', args: ['-c', `g++ ${filePath} -o /tmp/out && /tmp/out`] },
        'java': { command: 'sh', args: ['-c', `cd /tmp && javac ${filePath} && java ${path.basename(filePath, '.java')}`] },
        'c': { command: 'sh', args: ['-c', `gcc ${filePath} -o /tmp/out && /tmp/out`] },
        'go': { command: 'go', args: ['run', filePath] },
        'rust': { command: 'sh', args: ['-c', `rustc ${filePath} -o /tmp/out && /tmp/out`] },
        'php': { command: 'php', args: [filePath] },
        'ruby': { command: 'ruby', args: [filePath] },
        'bash': { command: 'bash', args: [filePath] }
    };
    return commands[language] || { command: 'cat', args: [filePath] };
}

function cleanup(filePath) {
    try {
        fs.unlinkSync(filePath);
    } catch (err) {
        // Ignore cleanup errors
    }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});