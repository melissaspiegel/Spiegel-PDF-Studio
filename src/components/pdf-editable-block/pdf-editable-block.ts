import { LitElement, css, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import 'mdui/components/button.js';
import type { PdfBlockType, PdfEditableBlock } from '../../types/pdf-document.types';
import { normalizeColor, normalizeLineHeight } from '../../utils/pdf-document/source-typography';
import { PdfSectionService } from '../../services/pdf-section.service';

const labels: Record<PdfBlockType, string> = {
  title: 'Name / title',
  subtitle: 'Professional title',
  heading: 'Section heading',
  paragraph: 'Paragraph',
  contact: 'Contact information',
  list: 'List item',
};

/**
 * Displays a resume block as document text. Activating Edit opens
 * a constrained, accessible inline editor.
 *
 * @fires block-change - Updated block, with stable ID.
 * @fires block-delete - ID of the block to delete.
 * @see {@link PdfEditableBlock}
 */
@customElement('spiegel-pdf-editable-block')
export class SpiegelPdfEditableBlock extends LitElement {
  @property({ attribute: false })
  block?: PdfEditableBlock;

  @property({ type: Boolean })
  disabled = false;

  @state() private _editing = false;

  private get _singleLine(): boolean {
    return Boolean(this.block && ['title', 'subtitle', 'heading'].includes(this.block.type));
  }

  render() {
    const block = this.block;
    if (!block) return html``;

    const style = styleMap({
      fontSize: `${block.formatting.fontSizePt}pt`,
      fontWeight: block.formatting.bold ? '700' : '400',
      fontStyle: block.formatting.italic ? 'italic' : 'normal',
      color: normalizeColor(block.formatting.color),
      lineHeight: String(normalizeLineHeight(block.formatting.lineHeight)),
    });

    return html`
      <div class="block">
        ${this._editing ? this._renderEditor(block) : html`
          <button
            class="preview ${block.type}"
            style=${style}
            type="button"
            ?disabled=${this.disabled}
            aria-label=${`Edit ${labels[block.type]}: ${block.content.slice(0, 60)}`}
            @click=${this._open}
          >${block.content || 'Click to add text'}</button>
        `}
      </div>
    `;
  }

  private _renderEditor(block: PdfEditableBlock) {
    const label = labels[block.type];
    return html`
      <div class="editor">
        <div class="controls">
          <label>Section type
            <select
              .value=${block.type}
              ?disabled=${this.disabled}
              @change=${this._changeType}
            >
              ${(Object.keys(labels) as PdfBlockType[]).map((type) => html`
                <option value=${type} ?selected=${type === block.type}>${labels[type]}</option>
              `)}
            </select>
          </label>
          <label>Font size (pt)
            <input type="number" min="8" max="32" step="0.5"
              .value=${String(block.formatting.fontSizePt)}
              ?disabled=${this.disabled}
              @change=${this._changeSize}>
          </label>
          <label class="check">
            <input type="checkbox" .checked=${block.formatting.bold}
              ?disabled=${this.disabled} @change=${this._changeBold}>
            Bold
          </label>
          <label class="check">
            <input type="checkbox" .checked=${Boolean(block.formatting.italic)}
              ?disabled=${this.disabled} @change=${this._changeItalic}>
            Italic
          </label>
          <label>Text color
            <input type="color" .value=${normalizeColor(block.formatting.color)}
              ?disabled=${this.disabled} @input=${this._changeColor}>
          </label>
          <label>Line height
            <input type="number" min="1.1" max="2.5" step="0.05"
              .value=${String(normalizeLineHeight(block.formatting.lineHeight))}
              ?disabled=${this.disabled} @change=${this._changeLineHeight}>
          </label>
        </div>

        <label class="text-label">${label}
          ${this._singleLine ? html`
            <input id="content" type="text" .value=${block.content}
              ?disabled=${this.disabled} @input=${this._changeContent}>
          ` : html`
            <textarea id="content" rows="5" .value=${block.content}
              ?disabled=${this.disabled} @input=${this._changeContent}></textarea>
          `}
        </label>

        <div class="actions">
          <mdui-button variant="text" ?disabled=${this.disabled} @click=${this._delete}>
            Remove section
          </mdui-button>
          <mdui-button ?disabled=${this.disabled} @click=${this._close}>Done</mdui-button>
        </div>
      </div>
    `;
  }

  private async _open(): Promise<void> {
    this._editing = true;
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLElement>('#content')?.focus();
  }

  private async _close(): Promise<void> {
    this._editing = false;
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLElement>('.preview')?.focus();
  }

  private _changeContent(event: Event): void {
    const input = event.currentTarget as HTMLInputElement | HTMLTextAreaElement;
    if (this.block) this._emit({ ...this.block, content: input.value });
  }

  private _changeType(event: Event): void {
    if (!this.block) return;
    const type = (event.currentTarget as HTMLSelectElement).value as PdfBlockType;
    this._emit({
      ...this.block, type,
      formatting: PdfSectionService.formattingFor(type),
      content: ['title', 'subtitle', 'heading'].includes(type)
        ? this.block.content.replace(/\r?\n/g, ' ')
        : this.block.content,
    });
  }

  private _changeSize(event: Event): void {
    if (!this.block) return;
    const input = event.currentTarget as HTMLInputElement;
    const size = input.valueAsNumber;
    if (!Number.isFinite(size) || size < 8 || size > 32) {
      input.value = String(this.block.formatting.fontSizePt);
      return;
    }
    this._emit({ ...this.block, formatting: { ...this.block.formatting, fontSizePt: size } });
  }

  private _changeBold(event: Event): void {
    if (!this.block) return;
    const bold = (event.currentTarget as HTMLInputElement).checked;
    this._emit({ ...this.block, formatting: { ...this.block.formatting, bold } });
  }

  /** Applies italic emphasis to the current block. */
  private _changeItalic(event: Event): void {
    if (!this.block) return;
    const italic = (event.currentTarget as HTMLInputElement).checked;
    this._emit({ ...this.block, formatting: { ...this.block.formatting, italic } });
  }

  /** Applies a validated sRGB color. */
  private _changeColor(event: Event): void {
    if (!this.block) return;
    const color = normalizeColor((event.currentTarget as HTMLInputElement).value);
    this._emit({ ...this.block, formatting: { ...this.block.formatting, color } });
  }

  /** Applies the same line-height multiplier to preview and export. */
  private _changeLineHeight(event: Event): void {
    if (!this.block) return;
    const input = event.currentTarget as HTMLInputElement;
    const lineHeight = normalizeLineHeight(input.valueAsNumber);
    input.value = String(lineHeight);
    this._emit({ ...this.block, formatting: { ...this.block.formatting, lineHeight } });
  }

  private _emit(block: PdfEditableBlock): void {
    this.dispatchEvent(new CustomEvent<PdfEditableBlock>('block-change', {
      detail: block, bubbles: true, composed: true,
    }));
  }

  private _delete(): void {
    if (!this.block || !window.confirm('Remove this section from the editable document?')) return;
    this.dispatchEvent(new CustomEvent<string>('block-delete', {
      detail: this.block.id, bubbles: true, composed: true,
    }));
  }

  static styles = css`
    :host { display: block; min-width: 0; }
    .preview {
      display: block; width: 100%; border: 1px solid transparent;
      padding: 4px 6px; background: transparent; color: inherit;
      text-align: left; font-family: Arial, Helvetica, sans-serif;
      line-height: 1.35; white-space: pre-wrap; overflow-wrap: anywhere;
      cursor: text; border-radius: 4px;
    }
    .preview:hover, .preview:focus-visible {
      border-color: #7050b5;
      outline: 2px solid #7050b5; outline-offset: 1px;
    }
    .heading { margin-top: 7px; }
    .editor {
      padding: 12px; border: 2px solid #7050b5;
      border-radius: 6px; margin: 4px 0; background: #faf8ff;
    }
    .controls, .actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: end; }
    .actions { justify-content: space-between; margin-top: 8px; }
    label { display: grid; gap: 4px; font-size: 13px; }
    .check { display: flex; align-items: center; align-self: center; }
    .text-label { margin-top: 12px; }
    select, input:not([type="checkbox"]), textarea {
      font: inherit; color: #172334; background: #fff; padding: 8px;
      border: 1px solid #817b88; border-radius: 5px; box-sizing: border-box;
    }
    input[type="number"] { width: 88px; }
    input[type="color"] { width: 56px; height: 36px; padding: 3px; }
    input[type="text"], textarea { width: 100%; font-size: 16px; line-height: 1.5; }
    textarea { resize: vertical; min-height: 80px; }
    input:focus-visible, textarea:focus-visible, select:focus-visible {
      outline: 2px solid #7050b5; outline-offset: 2px;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'spiegel-pdf-editable-block': SpiegelPdfEditableBlock;
  }
}
