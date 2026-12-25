import { LitElement, css, html } from 'lit';
import {
  customElement,
  property,
  state,
} from 'lit/decorators.js';
import '../pdf-formatting-toolbar';
import 'mdui/components/collapse.js';
import 'mdui/components/collapse-item.js';
import type {
  PdfFormatting,
} from '../../types/pdf-formatting.types';

import {
  PdfFormattingService,
} from '../../services/pdf-formatting.service';
import 'mdui/components/button.js';
import 'mdui/components/text-field.js';
import 'mdui/components/circular-progress.js';

import { PdfEditorService } from '../../services/pdf-editor.service';
import type { Collapse } from 'mdui/components/collapse.js';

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

/**
 * Identifies the currently expanded editor panels.
 *
 * @remarks
 * Find and Replace is expanded by default.
 */
@state()
private _openPanels: string[] = ['find-replace'];

  /**
 * Active typography settings shared between the
 * formatting toolbar and PDF editing service.
 */
  @state()
  private _formatting: PdfFormatting =
    PdfFormattingService.load();

render() {
  return html`
    <mdui-collapse
      .value=${this._openPanels}
      @change=${this._handlePanelChange}
    >
      <mdui-collapse-item value="formatting">
        ${this._renderPanelHeader(
          'formatting',
          'Text formatting'
        )}

        <div id="panel-formatting">
          <spiegel-pdf-formatting-toolbar
            .formatting=${this._formatting}
            .previewText=${this._replacementText}
            ?disabled=${this._loading}
            @formatting-change=${this._handleFormattingChange}
            @formatting-export=${this._handleFormattingExport}
          ></spiegel-pdf-formatting-toolbar>
        </div>
      </mdui-collapse-item>

      <mdui-collapse-item value="find-replace">
        ${this._renderPanelHeader(
          'find-replace',
          'Find and replace'
        )}

        <div id="panel-find-replace">
          ${this._renderFindReplace()}
        </div>
      </mdui-collapse-item>
    </mdui-collapse>
     ${this._renderStatus()}
  `;
}

/**
 * Renders the Find and Replace interface.
 *
 * @remarks
 * Input values are maintained in reactive component state
 * and preserved when the panel is collapsed.
 *
 * @see {@link PdfEditorService.replaceText}
 */
private _renderFindReplace() {
  return html`
    <section aria-label="Find and replace PDF text">
      <div class="fields">
        <mdui-text-field
          label="Find text"
          variant="outlined"
          .value=${this._originalText}
          ?disabled=${this._loading}
          @input=${this._handleOriginalTextChange}
        ></mdui-text-field>

        <mdui-text-field
          label="Replace with"
          variant="outlined"
          .value=${this._replacementText}
          ?disabled=${this._loading}
          @input=${this._handleReplacementTextChange}
        ></mdui-text-field>

        <mdui-button
          variant="filled"
          ?disabled=${this._isReplaceDisabled()}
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
    </section>
  `;
}

/**
 * Updates the text used to search the PDF.
 *
 * @param event - Input event emitted by the text field.
 */
private _handleOriginalTextChange(event: Event): void {
  const control = event.currentTarget as HTMLElement & {
    value: string;
  };

  this._originalText = control.value;
}

/**
 * Updates the text to insert into the PDF.
 *
 * @param event - Input event emitted by the text field.
 */
private _handleReplacementTextChange(event: Event): void {
  const control = event.currentTarget as HTMLElement & {
    value: string;
  };

  this._replacementText = control.value;
}

  //region Event Handlers
  /**
 * Updates active typography and persists user preferences.
 *
 * @param event - The formatting configuration emitted
 * by the formatting toolbar.
 *
 * @see {@link PdfFormatting}
 */
  private _handleFormattingChange(
    event: CustomEvent<PdfFormatting>
  ): void {
    this._formatting = event.detail;

    try {
      PdfFormattingService.save(this._formatting);
    } catch {
      this._error = 'Unable to save formatting preferences.';
    }
  }

  /**
   * Exports the current typography configuration as JSON.
   */
  private _handleFormattingExport(): void {
    PdfFormattingService.export(this._formatting);
  }


/**
 * Determines whether text replacement is unavailable.
 *
 * @returns True when required inputs are missing
 * or a document modification is in progress.
 */
private _isReplaceDisabled(): boolean {
  return (
    this._loading ||
    !this.file ||
    !this._originalText.trim() ||
    !this._replacementText.trim()
  );
}

/**
 * Renders document editing feedback.
 *
 * @remarks
 * Status messages remain available even when the
 * editing panels are collapsed.
 */
private _renderStatus() {
  return html`
    <div class="status">
      <p class="error" role="alert">
        ${this._error}
      </p>

      <p class="success" role="status">
        ${this._success}
      </p>
    </div>
  `;
}

  //endregion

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
          this._replacementText,
          this._formatting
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

  /**
 * Synchronizes the active MDUI collapse panels
 * with the component's reactive state.
 */
private _handlePanelChange(event: Event): void {
  const collapse = event.currentTarget as Collapse;

  // Ignore change events from nested form controls.
  if (event.target !== collapse) return;

  this._openPanels = Array.isArray(collapse.value)
    ? [...collapse.value]
    : collapse.value
      ? [collapse.value]
      : [];
}

  /**
 * Renders a keyboard-accessible collapsible panel header.
 *
 * @param id - Unique panel identifier.
 * @param label - Visible panel heading.
 */
private _renderPanelHeader(
  id: string,
  label: string
) {
  const expanded = this._openPanels.includes(id);

  return html`
    <button
      slot="header"
      type="button"
      class="panel-header"
      aria-expanded=${String(expanded)}
      aria-controls=${`panel-${id}`}
    >
      ${label}

      <span
        class="chevron"
        aria-hidden="true"
      >
        ${expanded ? '▴' : '▾'}
      </span>
    </button>
  `;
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

    .panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 12px 24px;

  font: inherit;
  font-weight: 500;
  text-align: left;

  color: rgb(var(--mdui-color-on-surface));
  background: rgb(var(--mdui-color-surface));

  border: 0;
  border-bottom: 1px solid
    rgb(var(--mdui-color-outline-variant));

  cursor: pointer;
}

.panel-header:hover {
  background: rgb(var(--mdui-color-surface-container));
}

.panel-header:focus-visible {
  outline: 2px solid rgb(var(--mdui-color-primary));
  outline-offset: -3px;
}

.chevron {
  font-size: 18px;
}

.status {
  padding-inline: 24px;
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