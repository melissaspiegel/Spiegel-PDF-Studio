import { StandardFonts } from 'pdf-lib';

export const PDF_TYPOGRAPHY = {
  fontFamily: StandardFonts.Helvetica,
  boldFontFamily: StandardFonts.HelveticaBold,

  fontSize: {
    title: 20,
    heading: 12,
    body: 11,
    minimum: 10,
  },

  lineHeight: 1.3,

  color: {
    red: 0,
    green: 0,
    blue: 0,
  },

  pageMargins: {
    top: 48,
    right: 48,
    bottom: 48,
    left: 48,
  },
} as const;