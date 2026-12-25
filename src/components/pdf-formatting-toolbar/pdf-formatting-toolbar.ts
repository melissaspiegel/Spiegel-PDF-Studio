import { LitElement, css, html } from 'lit';

import {
  customElement,
  property,
} from 'lit/decorators.js';

import { styleMap } from 'lit/directives/style-map.js';

import 'mdui/components/select.js';
import 'mdui/components/menu-item.js';
import 'mdui/components/checkbox.js';
import 'mdui/components/button.js';

import type {
  PdfFormatting,
} from '../../types/pdf-formatting.types';

import {
  DEFAULT_FORMATTING,
} from '../../services/pdf-formatting.service';

/**
 * Supported standard PDF font families.
 *
 * @see {@link PdfFormatting}
 */
const FONT_FAMILIES = [
  'Helvetica',
  'Times-Roman',
  'Courier',
] as const;

/**
 * Supported typography sizes in PDF points.
 */
const FONT_SIZES = [
  8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32,
] as const;

/**
 * A reusable typography configuration toolbar.
 *
 * @remarks
 * This component is responsible for rendering formatting
 * controls and emitting user-requested changes.
 *
 * The parent component owns the formatting state and
 * handles persistence and document modification.
 *
 * @fires formatting-change - Emitted when formatting changes.
 * @fires formatting-export - Emitted when JSON export is requested.
 *
 * @see {@link PdfFormatting}
 */
@customElement('spiegel-pdf-formatting-toolbar')
export class SpiegelPdfFormattingToolbar extends LitElement {
  /** Current typography configuration. */
  @property({ attribute: false })
  formatting: PdfFormatting = {
    ...DEFAULT_FORMATTING,
  };

  /** Text displayed in the formatting preview. */
  @property({ type: String })
  previewText = 'Senior Software Engineer';

  /** Disables controls during PDF processing. */
  @property({ type: Boolean })
  disabled = false;

  render() {
    return html`
      <section aria-label="Text formatting">
        <div class="toolbar">
          ${this._renderTypographyControls()}
          ${this._renderStyleControls()}
          ${this._renderColorControl()}
        </div>

        ${this._renderPreview()}

        <div class="actions">
          <mdui-button
            variant="outlined"
            ?disabled=${this.disabled}
            @click=${this._requestExport}
          >
            Export formatting
          </mdui-button>
        </div>
      </section>
    `;
  }

  /**
   * Renders the font family and font-size controls.
   */
  private _renderTypographyControls() {
    return html`
      <mdui-select
        label="Font family"
        variant="outlined"
        class="font-family"
        .value=${this.formatting.fontFamily}
        ?disabled=${this.disabled}
        @change=${this._handleFontFamilyChange}
      >
        ${FONT_FAMILIES.map(
          (family) => html`
            <mdui-menu-item value=${family}>
              ${family}
            </mdui-menu-item>
          `
        )}
      </mdui-select>

      <mdui-select
        label="Font size"
        variant="outlined"
        class="font-size"
        .value=${String(this.formatting.fontSizePt)}
        ?disabled=${this.disabled}
        @change=${this._handleFontSizeChange}
      >
        ${FONT_SIZES.map(
          (size) => html`
            <mdui-menu-item value=${String(size)}>
              ${size} pt
            </mdui-menu-item>
          `
        )}
      </mdui-select>
    `;
  }

  /**
   * Renders controls for font weight, italic styling,
   * and underline decoration.
   */
  private _renderStyleControls() {
    return html`
      <div class="style-controls">
        <mdui-checkbox
          .checked=${this.formatting.fontWeight >= 600}
          ?disabled=${this.disabled}
          @change=${this._handleBoldChange}
        >
          Bold
        </mdui-checkbox>

        <mdui-checkbox
          .checked=${this.formatting.fontStyle === 'italic'}
          ?disabled=${this.disabled}
          @change=${this._handleItalicChange}
        >
          Italic
        </mdui-checkbox>

        <mdui-checkbox
          .checked=${this.formatting.underline}
          ?disabled=${this.disabled}
          @change=${this._handleUnderlineChange}
        >
          Underline
        </mdui-checkbox>
      </div>
    `;
  }

  /**
   * Renders a native, accessible color input.
   */
  private _renderColorControl() {
    return html`
      <label class="color-control">
        Text color

        <input
          type="color"
          .value=${this.formatting.color}
          ?disabled=${this.disabled}
          @input=${this._handleColorChange}
        />
      </label>
    `;
  }

  /**
   * Renders a browser-based approximation of the
   * selected PDF typography.
   *
   * @remarks
   * This preview does not represent the final fitted
   * font size calculated by the PDF editing service.
   */
  private _renderPreview() {
    const formatting = this.formatting;

    const styles = {
      fontFamily: this._getPreviewFont(),
      fontSize: `${formatting.fontSizePt}pt`,
      fontWeight: String(formatting.fontWeight),
      fontStyle: formatting.fontStyle,
      color: formatting.color,
      lineHeight: String(formatting.lineHeight),
      textDecoration: formatting.underline
        ? 'underline'
        : 'none',
    };

    return html`
      <div class="preview">
        <span class="preview-label">
          Formatting preview
        </span>

        <p style=${styleMap(styles)}>
          ${this.previewText || 'Sample text'}
        </p>
      </div>
    `;
  }

  /**
   * Resolves standard PDF fonts to browser font stacks.
   */
  private _getPreviewFont(): string {
    switch (this.formatting.fontFamily) {
      case 'Times-Roman':
        return '"Times New Roman", Times, serif';

      case 'Courier':
        return '"Courier New", Courier, monospace';

      default:
        return 'Helvetica, Arial, sans-serif';
    }
  }

  private _handleFontFamilyChange(event: Event) {
    const control = event.currentTarget as HTMLElement & {
      value: string;
    };

    this._updateFormatting({
      fontFamily: control.value,
    });
  }

  private _handleFontSizeChange(event: Event) {
    const control = event.currentTarget as HTMLElement & {
      value: string;
    };

    const fontSizePt = Number(control.value);

    if (!Number.isFinite(fontSizePt) || fontSizePt <= 0) {
      return;
    }

    this._updateFormatting({ fontSizePt });
  }

  private _handleBoldChange(event: Event) {
    const control = event.currentTarget as HTMLElement & {
      checked: boolean;
    };

    this._updateFormatting({
      fontWeight: control.checked ? 700 : 400,
    });
  }

  private _handleItalicChange(event: Event) {
    const control = event.currentTarget as HTMLElement & {
      checked: boolean;
    };

    this._updateFormatting({
      fontStyle: control.checked ? 'italic' : 'normal',
    });
  }

  private _handleUnderlineChange(event: Event) {
    const control = event.currentTarget as HTMLElement & {
      checked: boolean;
    };

    this._updateFormatting({
      underline: control.checked,
    });
  }

  private _handleColorChange(event: Event) {
    const control = event.currentTarget as HTMLInputElement;

    this._updateFormatting({
      color: control.value,
    });
  }

  /**
   * Emits a complete formatting configuration.
   *
   * @param changes - Individual properties to update.
   *
   * @see {@link PdfFormatting}
   * @see {@link https://www.typescriptlang.org/docs/handbook/utility-types.html#partialtype | Partial utility type}
   */
  private _updateFormatting(
    changes: Partial<PdfFormatting>
  ): void {
    const formatting = {
      ...this.formatting,
      ...changes,
    };

    this.dispatchEvent(
      new CustomEvent<PdfFormatting>(
        'formatting-change',
        {
          detail: formatting,
          bubbles: true,
          composed: true,
        }
      )
    );
  }

  /**
   * Requests export of the active formatting configuration.
   */
  private _requestExport(): void {
    this.dispatchEvent(
      new CustomEvent('formatting-export', {
        bubbles: true,
        composed: true,
      })
    );
  }

  static styles = css`
    :host {
      display: block;
    }

    section {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 16px;
      border-bottom: 1px solid
        rgb(var(--mdui-color-outline-variant));
    }

    .toolbar,
    .style-controls {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .font-family {
      width: 200px;
    }

    .font-size {
      width: 110px;
    }

    .color-control {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
    }

    input[type='color'] {
      width: 40px;
      height: 40px;
      cursor: pointer;
    }

    .preview {
      background: #ffffff;
      color: #111827;
      padding: 16px;
      border: 1px solid #d1d5db;
      border-radius: 8px;
    }

    .preview-label {
      color: #4b5563;
      font-size: 12px;
    }

    .preview p {
      margin: 12px 0 0;
      overflow-wrap: anywhere;
    }

    .actions {
      display: flex;
      justify-content: flex-end;
    }

    @media (max-width: 600px) {
      .font-family,
      .font-size {
        width: 100%;
      }
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'spiegel-pdf-formatting-toolbar':
      SpiegelPdfFormattingToolbar;
  }
}