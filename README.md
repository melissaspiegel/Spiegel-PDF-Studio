# Spiegel PDF Studio

An accessibility-focused, client-side PDF editing application built with Lit, TypeScript, MDUI, and modern Web Components.

Spiegel PDF Studio provides a foundation for editing existing PDF documents, customizing typography, analyzing hyperlinks, and improving resume compatibility with applicant tracking systems (ATS).

## Project Goals

- Provide an intuitive, browser-based PDF editing experience.
- Keep document processing local whenever possible.
- Preserve selectable and machine-readable PDF text.
- Improve document accessibility and resume parsing compatibility.
- Establish a maintainable, framework-agnostic component architecture.
- Build a foundation for intelligent career and resume management tools.

## Features

### PDF Document Management

- Local PDF file selection
- Embedded PDF document viewer
- Document navigation, search, and zoom
- PDF annotations and redaction
- Responsive document workspace
- PDF downloads

### Text Editing

- Find and replace existing PDF text
- Coordinate-based text positioning
- Original text redaction
- Replacement text rendering
- Baseline alignment
- Font-size calculation
- Text overflow validation
- Whitespace expansion and collision detection

### Typography

Formatting support is under active development.

- Configurable font family and size
- Font weight and italic styling
- Text color and underline support
- Persistent formatting preferences
- JSON formatting configuration export
- Contextual formatting detection planned

### ATS Optimization

- PDF hyperlink analysis
- Identification of hidden hyperlink destinations
- Conversion of hyperlink labels into visible URLs
- Machine-readable replacement text
- Future document structure and text extraction validation

ATS compatibility and PDF accessibility are development objectives, not guarantees of compliance.

## Technology Stack

| Technology | Responsibility |
|---|---|
| Lit | Reactive Web Components |
| TypeScript | Static typing and application logic |
| MDUI | Material Design UI components |
| Vite | Development server and build tooling |
| EmbedPDF | PDF rendering, text extraction, annotations, and redaction |
| pdf-lib | PDF modification and document generation |
| Local Storage | Formatting preferences |
| Vitest | Unit testing |
| Playwright | Browser integration testing |
| axe-core | Automated accessibility testing |
| TypeDoc | Developer API documentation |
| pnpm | Dependency management |

Some testing and documentation integrations are planned or under development.

## Getting Started

### Prerequisites

- Node.js
- pnpm
- Git

### Installation

```bash
git clone https://github.com/melissaspiegel/Spiegel-PDF-Studio.git

cd Spiegel-PDF-Studio

pnpm install
```

### Development

```bash
pnpm dev
```

Open the local URL provided by Vite.

### TypeScript Validation

```bash
pnpm exec tsc --noEmit
```

### Production Build

```bash
pnpm build

pnpm validate
```

### Preview Production Build

```bash
pnpm exec vite preview
```

## Project Architecture

The application follows a modular, responsibility-driven architecture.

```text
src/
├── components/
│   ├── pdf-viewer/
│   ├── pdf-upload/
│   ├── pdf-toolbar/
│   ├── pdf-text-editor/
│   └── pdf-formatting-toolbar/
├── config/
├── layout/
├── services/
├── styles/
├── types/
├── utils/
│   └── pdf-geometry/
├── main.ts
└── my-element.ts
```

This structure represents the intended architecture and evolves as features are implemented.

### Components

Components manage presentation, reactive state, user interactions, and custom events.

Components should delegate document processing and reusable business logic to services and utilities.

### Services

Services encapsulate application functionality, including:

- PDF document processing
- Text editing
- Hyperlink analysis
- Formatting preferences
- Document export

Services should remain independent of individual UI components wherever practical.

### Types

Shared TypeScript interfaces define contracts between components, services, and utilities.

Related interfaces may be grouped within a domain-specific type module.

### Utilities

Utilities provide reusable, focused calculations and transformations.

Pure functions are preferred wherever possible to simplify reasoning and unit testing.

### Configuration

Configuration modules centralize application defaults, typography settings, feature flags, and other reusable settings.

## File Naming Conventions

| File Type | Convention | Example |
|---|---|---|
| Component | kebab-case | `pdf-viewer.ts` |
| Service | `.service.ts` | `pdf-editor.service.ts` |
| Types | `.types.ts` | `pdf-formatting.types.ts` |
| Utilities | kebab-case | `quad-to-rect.ts` |
| Configuration | `.config.ts` | `pdf-formatting.config.ts` |
| Unit tests | `.test.ts` | `quad-to-rect.test.ts` |
| Integration tests | `.spec.ts` | `pdf-editor.spec.ts` |
| Barrel exports | `index.ts` | `index.ts` |

## Development Standards

### Code Quality

- Prefer small, single-responsibility functions and methods.
- Use meaningful names that communicate intent.
- Maintain strict TypeScript typing.
- Avoid unnecessary use of `any`.
- Use early returns to simplify branching.
- Separate business logic from presentation.
- Prefer pure utility functions.
- Avoid unnecessary duplication and premature abstraction.
- Organize modules by responsibility rather than enforcing one declaration per file.

### Documentation

Public interfaces, types, classes, and methods should include meaningful TSDoc comments.

Documentation should explain:

- Purpose and responsibilities
- Parameters and return values
- Expected behavior
- Exceptions and limitations
- Related types and methods
- Implementation decisions where useful

Example:

```typescript
/**
 * Determines whether two PDF rectangles intersect.
 *
 * @param first - The first rectangle.
 * @param second - The second rectangle.
 * @returns Whether the rectangles overlap.
 *
 * @see {@link PdfRect}
 */
```

Use `@link`, `@see`, `@remarks`, `@example`, and `@throws` where appropriate.

Useful references:

- [TypeScript Utility Types](https://www.typescriptlang.org/docs/handbook/utility-types.html)
- [TypeScript JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html)
- [TypeDoc Documentation](https://typedoc.org/)
- [TSDoc](https://tsdoc.org/)

## Testing Strategy

The project aims to incorporate testing throughout development rather than treating testing as a final implementation step.

### Unit Testing

Vitest will validate:

- Geometry calculations
- Formatting preferences
- Input validation
- Font resolution
- Collision detection
- Utility functions

Unit tests should be colocated with their corresponding implementation when practical.

### Browser Testing

Playwright will validate:

- PDF selection
- Document rendering
- Text replacement workflows
- Formatting interactions
- PDF export
- Keyboard navigation

### Accessibility Testing

Automated axe testing should be supplemented with manual evaluation, including:

- Keyboard-only navigation
- Visible focus indicators
- Accessible names and descriptions
- Error identification
- Screen reader behavior
- Logical reading order

Developer-facing UI accessibility and exported PDF accessibility should be evaluated separately.

## Git Workflow

Create a dedicated branch for each feature, fix, or maintenance task.

```bash
git switch main
git pull
git switch -c feat/spie-004-formatting-toolbar
```

### Commit Conventions

Follow Conventional Commits where practical.

```text
feat(editor): implement PDF text replacement
feat(ui): add formatting toolbar
feat(ats): analyze PDF hyperlinks
fix(editor): correct text baseline alignment
refactor(core): simplify PDF processing methods
test(geometry): validate rectangle intersections
docs: update developer documentation
chore(deps): update project dependencies
```

### Pull Requests

Pull requests should include:

- Clear title and summary
- Description of changes
- Architectural decisions
- Testing performed
- Accessibility considerations
- Known limitations

## Project Structure Commands

On macOS, install the `tree` utility:

```bash
brew install tree
```

Display the complete project structure while excluding dependencies and generated files:

```bash
tree -a --dirsfirst -I 'node_modules|.git|dist|coverage|.DS_Store|.vite'
```

Copy the project structure directly to the macOS clipboard:

```bash
tree -a --dirsfirst -I 'node_modules|.git|dist|coverage|.DS_Store|.vite' | pbcopy
```

Display only the application source structure:

```bash
tree src --dirsfirst
```

Copy only the source structure:

```bash
tree src --dirsfirst | pbcopy
```

## Development Roadmap

### Phase 1 — PDF Editing

- [x] PDF viewer integration
- [x] Local document selection
- [x] Full-width document workspace
- [x] Basic text replacement
- [ ] Complete smart whitespace expansion validation
- [ ] Complete hyperlink optimization validation

### Phase 2 — Formatting and Document Editing

- [ ] WYSIWYG formatting toolbar
- [ ] Persistent typography preferences
- [ ] Import and export formatting configurations
- [ ] Automatic source formatting detection
- [ ] Inline text editing
- [ ] Undo and redo
- [ ] Multiline editing and document reflow
- [ ] Custom font support

### Phase 3 — Developer Experience

- [ ] Comprehensive Vitest coverage
- [ ] Playwright integration testing
- [ ] Automated accessibility testing
- [ ] TypeDoc API documentation
- [ ] Continuous integration
- [ ] Production deployment

### Phase 4 — Career Intelligence

Expand Spiegel PDF Studio into a broader professional development platform.

- Daily engineering experience capture
- Structured JSON experience datasets
- Searchable professional knowledge base
- Job description analysis
- Evidence-based resume tailoring
- ATS optimization
- Interview preparation using verified professional experience
- Portfolio and case study generation

Career records should contain only information approved for external use. Confidential employer information and proprietary source code must not be included.

## Known Limitations

- Arbitrary PDF formatting cannot always be preserved.
- Existing font detection and matching require additional development.
- Replacement text is currently limited to supported single-line layouts.
- Complex document reflow is not yet supported.
- Collision detection does not account for every PDF graphic or layout element.
- Exported PDF accessibility and ATS compatibility require further validation.

## Author

**Melissa R. Spiegel**

Software Engineer specializing in Web Components, frontend architecture, accessibility, and modern application development.

- [GitHub](https://github.com/melissaspiegel)

## Project Status

Active development.

Spiegel PDF Studio is being developed incrementally, with real-world usability, maintainable architecture, accessibility, and developer experience as primary priorities.