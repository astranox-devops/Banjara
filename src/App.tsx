
import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import CharacterUniverse from "./components/CharacterUniverse";
import AsciiVideo from "./components/AsciiVideo";
import "./App.css";

function App() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);

  function handleVideo(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file || !file.type.startsWith("video/")) return;

    setVideoFile(file);
  }

  return (
    <main className="app">
      {!videoFile && <CharacterUniverse />}

      <header className="navbar">
        <h1>BANJARA</h1>
      </header>

      {!videoFile ? (
        <section className="main-content">
          <div
            className="upload-card"
            onClick={() => inputRef.current?.click()}
          >
            <input
              ref={inputRef}
              type="file"
              accept="video/*"
              hidden
              onChange={handleVideo}
            />

            <div className="upload-icon">
              <Upload size={25} />
            </div>

            <button
              className="upload-button"
              onClick={(event) => {
                event.stopPropagation();
                inputRef.current?.click();
              }}
            >
              <Upload size={17} />
              Upload video
            </button>
          </div>
        </section>
      ) : (
        <AsciiVideo file={videoFile} />
      )}
    </main>
  );
}

export default App;
