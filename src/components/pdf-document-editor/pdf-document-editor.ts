import { LitElement, css, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import type { PropertyValues } from 'lit';
import 'mdui/components/button.js';
import '../pdf-editable-block/pdf-editable-block';
import type {
  PdfEditableBlock, PdfEditableDocument,
} from '../../types/pdf-document.types';
import { PdfExtractionService } from '../../services/pdf-extraction.service';
import { PdfSectionService } from '../../services/pdf-section.service';
import { PdfDocumentExportService } from '../../services/pdf-document-export.service';

/**
 * Local, reflowable resume editor. The original File is never modified.
 *
 * @fires pdf-document-exported - The newly generated PDF file.
 * @see {@link PdfEditableDocument}
 */
@customElement('spiegel-pdf-document-editor')
export class SpiegelPdfDocumentEditor extends LitElement {
  @property({ attribute: false })
  file?: File;

  @state() private _document?: PdfEditableDocument;
  @state() private _loading = false;
  @state() private _exporting = false;
  @state() private _error = '';
  @state() private _status = '';

  private _request = 0;

  protected updated(changed: PropertyValues): void {
    if (changed.has('file')) {
      const request = ++this._request;
      this._document = undefined;
      this._error = '';
      this._status = '';
      this._exporting = false;
      if (this.file) void this._load(this.file, request);
      else this._loading = false;
    }
  }

  private async _load(file: File, request: number): Promise<void> {
    this._loading = true;
    try {
      const lines = await PdfExtractionService.extract(file);
      if (request !== this._request) return;
      this._document = PdfSectionService.createDocument(file.name, lines);
      this._status = 'Document ready to edit. Review section detection against the original PDF.';
    } catch (error) {
      if (request === this._request) this._error = this._message(error);
    } finally {
      if (request === this._request) this._loading = false;
    }
  }

  render() {
    if (!this.file) return html``;

    return html`
      <section aria-label="Structured PDF editor" aria-busy=${String(this._loading || this._exporting)}>
        <header>
          <div>
            <h2>Edit document</h2>
            <p>Click a section to change its text or formatting.</p>
          </div>
          <mdui-button
            ?disabled=${!this._document || this._loading || this._exporting || !this._document.blocks.some((block) => block.content.trim())}
            @click=${this._export}
          >${this._exporting ? 'Exporting…' : 'Download PDF'}</mdui-button>
        </header>
        ${this._loading ? html`<p>Reading PDF…</p>` : null}
        <p role="alert" class="error">${this._error}</p>
        <p role="status" class="status">${this._status}</p>

        ${this._document ? html`
          <div class="canvas">
            <div class="sheet">
              ${repeat(this._document.blocks, (block) => block.id, (block) => html`
                <spiegel-pdf-editable-block
                  .block=${block}
                  ?disabled=${this._exporting}
                  @block-change=${this._updateBlock}
                  @block-delete=${this._deleteBlock}
                ></spiegel-pdf-editable-block>
              `)}
              <div class="add">
                <mdui-button variant="outlined" ?disabled=${this._exporting} @click=${this._addBlock}>
                  Add section
                </mdui-button>
              </div>
            </div>
          </div>
        ` : null}
      </section>
    `;
  }

  private _updateBlock(event: CustomEvent<PdfEditableBlock>): void {
    if (!this._document || this._exporting) return;
    this._document = {
      ...this._document,
      blocks: this._document.blocks.map((block) =>
        block.id === event.detail.id ? event.detail : block),
    };
    this._status = '';
  }

  private _deleteBlock(event: CustomEvent<string>): void {
    if (!this._document || this._exporting) return;
    this._document = {
      ...this._document,
      blocks: this._document.blocks.filter((block) => block.id !== event.detail),
    };
    this._status = 'Section removed.';
  }

  private _addBlock(): void {
    if (!this._document || this._exporting) return;
    this._document = {
      ...this._document,
      blocks: [...this._document.blocks, {
        id: crypto.randomUUID(), type: 'paragraph', content: '',
        pageIndex: this._document.blocks.at(-1)?.pageIndex ?? 0,
        formatting: PdfSectionService.formattingFor('paragraph'),
      }],
    };
    this._status = 'Section added at the end of the document.';
  }

  private async _export(): Promise<void> {
    if (!this._document || this._exporting) return;
    const request = this._request;
    this._exporting = true;
    this._error = '';
    this._status = '';

    try {
      const file = await PdfDocumentExportService.export(this._document);
      if (request !== this._request) return;
      this._download(file);

      this.dispatchEvent(new CustomEvent('pdf-document-exported', {
        detail: { file }, bubbles: true, composed: true,
      }));
      this._status = 'PDF download started. Your source PDF is unchanged.';
    } catch (error) {
      if (request === this._request) this._error = this._message(error);
    } finally {
      if (request === this._request) this._exporting = false;
    }
  }

  private _download(file: File): void {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  private _message(error: unknown): string {
    return error instanceof Error ? error.message : 'Unable to process document.';
  }

  static styles = css`
    :host { display: block; width: 100%; text-align: left; }
    header { display: flex; justify-content: space-between; gap: 16px;
      align-items: center; flex-wrap: wrap; padding: 16px 24px; }
    h2 { margin: 0 0 4px; font-size: 20px; }
    p { margin: 0; font-size: 14px; }
    .error { color: rgb(var(--mdui-color-error, 186 26 26)); margin: 0 24px; }
    .status { margin: 0 24px; }
    .error:not(:empty), .status:not(:empty) { margin-bottom: 12px; }
    .canvas { background: #e9eaed; padding: 24px 12px; }
    .sheet {
      box-sizing: border-box; width: min(816px, 100%); min-height: 840px;
      padding: clamp(18px, 5vw, 64px); margin: 0 auto;
      background: #fff; color: #172334;
      box-shadow: 0 4px 24px #0002; font-family: Arial, Helvetica, sans-serif;
      color-scheme: light;
    }
    .add { display: flex; justify-content: center; margin-top: 20px; }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'spiegel-pdf-document-editor': SpiegelPdfDocumentEditor;
  }
}
