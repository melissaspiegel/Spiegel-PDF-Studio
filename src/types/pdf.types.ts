export interface PdfTextReplacement {
  pageIndex: number;
  originalText: string;
  replacementText: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  color: string;
}