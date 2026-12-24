import { LitElement, css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import '@embedpdf/viewer';

@customElement('spiegel-pdf-viewer')
export class SpiegelPdfViewer extends LitElement {
  @property({ attribute: false })
  file?: File;

  render() {
    return html`
      <embedpdf-viewer
        .config=${{
          src: this.file,
          theme: 'system',
          features: {
            redaction: true,
          },
        }}
      ></embedpdf-viewer>
    `;
  }

  static styles = css`
  :host {
    display: block;
    flex: 1;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
  }

  embedpdf-viewer {
    display: block;
    width: 100%;
    height: 100%;
  }
`;
}

declare global {
  interface HTMLElementTagNameMap {
    'spiegel-pdf-viewer': SpiegelPdfViewer;
  }
}