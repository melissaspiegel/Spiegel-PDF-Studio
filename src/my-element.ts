import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import './components/pdf-document-editor';
import './components/pdf-viewer';
import './components/pdf-text-editor';
import { keyed } from 'lit/directives/keyed.js';
import 'mdui/components/button.js';
import 'mdui/components/card.js';
import 'mdui/components/divider.js';

@customElement('my-element')
export class MyElement extends LitElement {
  @state()
  private _file?: File;

  @state()
  private _error = '';

  render() {
    return html`
      <header>
        <span class="brand">Spiegel PDF Studio</span>

        ${this._file
          ? html`
              <mdui-button
                variant="outlined"
                @click=${this._closeDocument}
              >
                Close document
              </mdui-button>
            `
          : null}
      </header>

      ${this._file
        ? this._renderWorkspace()
        : this._renderLandingPage()}
    `;
  }

  private _renderLandingPage() {
    return html`
      <main id="center">
        <div class="hero">
          <h1>Your PDF. Your edits.</h1>

          <p>
            Open and edit PDF documents directly
            in your browser.
          </p>
        </div>

        <mdui-card
          variant="outlined"
          class="upload-card"
        >
          <h2>Choose a PDF document</h2>

          <p>Select a PDF to get started.</p>

          <input
            id="file-input"
            type="file"
            accept="application/pdf,.pdf"
            @change=${this._handleFileChange}
            hidden
          />

          <mdui-button
            @click=${this._openFilePicker}
          >
            Select PDF
          </mdui-button>

          ${this._error
            ? html`
                <p role="alert" class="error">
                  ${this._error}
                </p>
              `
            : null}
        </mdui-card>

        <p class="privacy">
          Your documents remain in your browser.
        </p>
      </main>

      <section id="next-steps">
        <div>
          <h2>PDF Editor</h2>
          <p>
            View, annotate and modify PDF documents.
          </p>
        </div>

        <div>
          <h2>Resume Studio</h2>
          <p>
            Manage and customize your professional resume.
          </p>
        </div>
      </section>
    `;
  }

private _renderWorkspace() {
  return html`
    <spiegel-pdf-text-editor
      .file=${this._file}
      @pdf-updated=${this._handlePdfUpdated}
    ></spiegel-pdf-text-editor>

    <main class="workspace">
      ${keyed(
        this._file,
        html`
          <spiegel-pdf-document-editor
  .file=${this._file}
></spiegel-pdf-document-editor>
        `
      )}
    </main>
  `;
}

private _handlePdfUpdated(
  event: CustomEvent<{
    file: File;
    originalFile: File;
  }>
) {
  if (this._file !== event.detail.originalFile) {
    return;
  }

  this._file = event.detail.file;
}

  private _openFilePicker() {
    this.renderRoot
      .querySelector<HTMLInputElement>('#file-input')
      ?.click();
  }

  private _handleFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      this._error = 'Please select a PDF document.';
      return;
    }

    this._error = '';
    this._file = file;
  }

  private _closeDocument() {
    this._file = undefined;
  }

  static styles = css`
    :host {
    height: 100dvh;
      --text: #6b6375;
      --text-h: #08060d;
      --bg: #ffffff;
      --border: #e5e4e7;
      --accent: #7c3aed;
      --sans: system-ui, 'Segoe UI', Roboto, sans-serif;

      display: flex;
      flex-direction: column;
      min-height: 100svh;
      margin: 0 auto;
      box-sizing: border-box;
      font: 16px/1.5 var(--sans);
      color: var(--text);
      background: var(--bg);
    }

    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 16px 24px;
      border-bottom: 1px solid var(--border);
    }

    .brand {
      color: var(--text-h);
      font-size: 20px;
      font-weight: 600;
    }

    h1,
    h2 {
      color: var(--text-h);
      font-weight: 500;
    }

    h1 {
      font-size: clamp(36px, 5vw, 56px);
      letter-spacing: -1.68px;
      margin: 0 0 16px;
    }

    h2 {
      font-size: 24px;
      margin: 0 0 8px;
    }

    p {
      margin: 0;
    }

    #center {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex: 1;
      gap: 32px;
      padding: 64px 24px;
      text-align: center;
    }

    .upload-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      width: 100%;
      max-width: 560px;
      padding: 48px 24px;
      box-sizing: border-box;
      border: 2px dashed var(--accent);
      border-radius: 24px;
    }

    .privacy {
      font-size: 14px;
    }

    .error {
      color: #b91c1c;
    }

    #next-steps {
      display: grid;
      grid-template-columns: 1fr 1fr;
      width: 100%;
      max-width: 1126px;
      margin: 0 auto;
      border-top: 1px solid var(--border);
    }

    #next-steps > div {
      padding: 32px;
    }

    #next-steps > div:first-child {
      border-right: 1px solid var(--border);
    }

  .workspace {
      display: flex;
      flex: 1;
      width: 100%;
      min-height: 750px;
      min-width: 0;
      overflow: scroll;
}

    @media (prefers-color-scheme: dark) {
      :host {
        --text: #c4c4cc;
        --text-h: #f3f4f6;
        --bg: #16171d;
        --border: #2e303a;
        --accent: #c084fc;
      }

      .error {
        color: #fca5a5;
      }
    }

    @media (max-width: 768px) {
      #center {
        padding: 32px 20px;
      }

      #next-steps {
        grid-template-columns: 1fr;
      }

      #next-steps > div:first-child {
        border-right: none;
        border-bottom: 1px solid var(--border);
      }
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'my-element': MyElement;
  }
}