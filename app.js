let editor;

// Initialize Ace Editor
window.addEventListener('load', function() {
    editor = ace.edit("editor");
    editor.setTheme("ace/theme/monokai");
    editor.session.setMode("ace/mode/python");
    editor.setFontSize(14);
    
    // Default code
    editor.setValue(`print("Hello, World!")\nprint("Welcome to Code Runner")`);
});

function changeLanguage() {
    const lang = document.getElementById('language').value;
    const modes = {
        'python': 'python',
        'javascript': 'javascript',
        'cpp': 'c_cpp',
        'java': 'java',
        'c': 'c_cpp',
        'go': 'golang',
        'rust': 'rust',
        'php': 'php',
        'ruby': 'ruby',
        'bash': 'bash'
    };
    
    editor.session.setMode(`ace/mode/${modes[lang]}`);
    
    // Set default code
    const defaults = {
        'python': 'print("Hello, World!")',
        'javascript': 'console.log("Hello, World!");',
        'cpp': '#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Hello, World!" << endl;\n    return 0;\n}',
        'java': 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}',
        'c': '#include <stdio.h>\nint main() {\n    printf("Hello, World!");\n    return 0;\n}',
        'go': 'package main\nimport "fmt"\nfunc main() {\n    fmt.Println("Hello, World!")\n}',
        'rust': 'fn main() {\n    println!("Hello, World!");\n}',
        'php': '<?php\necho "Hello, World!";\n?>',
        'ruby': 'puts "Hello, World!"',
        'bash': 'echo "Hello, World!"'
    };
    
    editor.setValue(defaults[lang] || '');
}

async function runCode() {
    const code = editor.getValue();
    const language = document.getElementById('language').value;
    const output = document.getElementById('output');
    const loading = document.getElementById('loading');
    
    loading.style.display = 'block';
    output.innerHTML = '';
    
    try {
        const response = await fetch('/api/execute', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                code: code,
                language: language
            })
        });
        
        const result = await response.json();
        loading.style.display = 'none';
        
        if (result.success) {
            output.innerHTML = result.output || '(No output)';
            output.classList.remove('error');
        } else {
            output.innerHTML = `<span class="error">${result.error}</span>`;
            output.classList.add('error');
        }
    } catch (err) {
        loading.style.display = 'none';
        output.innerHTML = `<span class="error">Error: ${err.message}</span>`;
        output.classList.add('error');
    }
}

function clearCode() {
    editor.setValue('');
    document.getElementById('output').innerHTML = '';
}