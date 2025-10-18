import React, { useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import './App.css';

function App() {
  const [code, setCode] = useState(`function greet(name) {\n  // write a friendly greeting\n}`);
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const editorRef = useRef(null);

  function handleEditorDidMount(editor) {
    editorRef.current = editor;
  }

  async function callAssist(task) {
    setLoading(true);
    setOutput('');
    const selection = editorRef.current
      ? editorRef.current.getModel().getValueInRange(editorRef.current.getSelection())
      : '';
    const payload = { task, codeContext: code, selection };
    try {
      const res = await fetch('http://localhost:4000/api/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.ok) setOutput(data.completion);
      else setOutput('Error: ' + JSON.stringify(data.error));
    } catch (err) {
      setOutput('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  function insertCompletion() {
    if (!editorRef.current) return;
    const position = editorRef.current.getPosition();
    editorRef.current.executeEdits('', [{
      range: new window.monaco.Range(position.lineNumber, position.column, position.lineNumber, position.column),
      text: '\n' + output,
      forceMoveMarkers: true
    }]);
  }

  return (
    <div className="deva-container">
      <header>
        <h1>DEVA — Your Indian Coding Assistant</h1>
        <p>Powered by Groq Llama 3 (Cloud)</p>
      </header>

      <Editor
        height="60vh"
        defaultLanguage="javascript"
        value={code}
        onChange={(v) => setCode(v)}
        onMount={handleEditorDidMount}
      />

      <div className="deva-buttons">
        <button onClick={() => callAssist('complete')} disabled={loading}>Complete</button>
        <button onClick={() => callAssist('explain')} disabled={loading}>Explain</button>
        <button onClick={() => callAssist('tests')} disabled={loading}>Generate Tests</button>
        <button onClick={insertCompletion} disabled={!output}>Insert Output</button>
        <span>{loading ? 'Working…' : ''}</span>
      </div>

      <div className="deva-output">
        <h3>Assistant Output</h3>
        <pre>{output}</pre>
      </div>
    </div>
  );
}

export default App;
