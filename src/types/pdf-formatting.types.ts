/** Shared formatting settings for PDF text, kept in one place so components don't each define their own. */
export interface PdfFormatting {
  fontFamily: string;
  fontSizePt: number;
  fontWeight: number;
  fontStyle: 'normal' | 'italic';
  color: string;
  lineHeight: number;
  letterSpacing: number;
  underline: boolean;
}

export interface PdfTextStyle {
  text: string;
  pageIndex: number;
  formatting: Partial<PdfFormatting>;
  position: {
    x: number;
    y: number;
    baseline: number;
    width: number;
    height: number;
  };
}