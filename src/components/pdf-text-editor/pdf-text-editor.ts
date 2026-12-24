import { LitElement, css, html } from 'lit';
import {
  customElement,
  property,
  state,
} from 'lit/decorators.js';

import 'mdui/components/button.js';
import 'mdui/components/text-field.js';
import 'mdui/components/circular-progress.js';

import { PdfEditorService } from '../../services/pdf-editor.service';

@customElement('spiegel-pdf-text-editor')
export class SpiegelPdfTextEditor extends LitElement {
  @property({ attribute: false })
  file?: File;

  @state()
  private _originalText = '';

  @state()
  private _replacementText = '';

  @state()
  private _loading = false;

  @state()
  private _error = '';

  @state()
  private _success = '';

  render() {
    return html`
      <section aria-label="Find and replace PDF text">
        <div class="fields">
          <mdui-text-field
            label="Find text"
            variant="outlined"
            .value=${this._originalText}
            ?disabled=${this._loading}
            @input=${(event: Event) => {
              this._originalText = (
                event.target as HTMLInputElement
              ).value;
            }}
          ></mdui-text-field>

          <mdui-text-field
            label="Replace with"
            variant="outlined"
            .value=${this._replacementText}
            ?disabled=${this._loading}
            @input=${(event: Event) => {
              this._replacementText = (
                event.target as HTMLInputElement
              ).value;
            }}
          ></mdui-text-field>

          <mdui-button
            variant="filled"
            ?disabled=${this._loading ||
            !this.file ||
            !this._originalText.trim() ||
            !this._replacementText.trim()}
            @click=${this._replaceText}
          >
            Replace text
          </mdui-button>

          ${this._loading
            ? html`
                <mdui-circular-progress
                  aria-label="Updating PDF"
                ></mdui-circular-progress>
              `
            : null}
        </div>

        ${this._error
          ? html`
              <p class="error" role="alert">
                ${this._error}
              </p>
            `
          : null}

        <p class="success" role="status">
          ${this._success}
        </p>
      </section>
    `;
  }

  private async _replaceText() {
    if (!this.file || this._loading) return;

    const originalFile = this.file;

    this._loading = true;
    this._error = '';
    this._success = '';

    try {
      const updatedFile =
        await PdfEditorService.replaceText(
          originalFile,
          this._originalText,
          this._replacementText
        );

      this.dispatchEvent(
        new CustomEvent('pdf-updated', {
          detail: {
            file: updatedFile,
            originalFile,
          },
          bubbles: true,
          composed: true,
        })
      );

      this._success = 'Text replaced successfully.';
    } catch (error) {
      this._error =
        error instanceof Error
          ? error.message
          : 'Unable to update PDF.';
    } finally {
      this._loading = false;
    }
  }

  static styles = css`
    :host {
      display: block;
      width: 100%;
    }

    section {
      padding: 16px 24px;
      border-bottom: 1px solid
        rgb(var(--mdui-color-outline-variant));
    }

    .fields {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    mdui-text-field {
      flex: 1;
      min-width: min(200px, 100%);
    }

    mdui-circular-progress {
      width: 24px;
      height: 24px;
    }

    .error {
      color: rgb(var(--mdui-color-error));
    }

    .success {
      color: inherit;
    }

    p {
      margin: 8px 0 0;
      font-size: 14px;
    }

    p:empty {
      margin: 0;
    }

    @media (max-width: 600px) {
      .fields {
        flex-direction: column;
        align-items: stretch;
      }
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'spiegel-pdf-text-editor': SpiegelPdfTextEditor;
  }
}