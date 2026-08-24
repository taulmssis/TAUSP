import React, { useRef, useState } from 'react';

export default function MaterialsViewC() {
  const fileInputRef = useRef(null);
  const [files, setFiles] = useState([]);

  const handleUploadClick = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];

    if (!selectedFile) {
      return;
    }

    setFiles((prevFiles) => [
      ...prevFiles,
      selectedFile
    ]);

    // Allows the same file to be selected again later
    e.target.value = '';
  };

  return (
    <section>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <h3>Course Materials</h3>

        <button
          className="btn-primary"
          onClick={handleUploadClick}
          style={{
            padding: '6px 12px',
            fontSize: '0.8rem',
            border: 'none',
            cursor: 'pointer'
          }}
        >
          + Upload File
        </button>

        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
      </div>

      <p
        style={{
          marginTop: '8px',
          fontSize: '0.85rem',
          color: '#666'
        }}
      >
        Lecture slides, syllabi, and reading resources.
      </p>

      {files.length > 0 && (
        <div style={{ marginTop: '20px' }}>
          <h4>Uploaded Files</h4>

          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              style={{
                padding: '10px',
                borderBottom: '1px solid #eee'
              }}
            >
              📄 {file.name}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}