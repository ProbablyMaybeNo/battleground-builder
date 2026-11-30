import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { NumberField, TextField } from './Controls';
import LibraryValidationMessage from './LibraryValidationMessage';
import { CHANGES_NOT_SAVED_BANNER, libraryValidationNotice } from '../simulation/contentValidationCopy';

describe('library validation presentation', () => {
  it('shows the unsaved banner and friendly alert, with the raw path collapsed', () => {
    const notice = libraryValidationNotice('$.stats[0].name: expected a non-empty string');
    const html = renderToStaticMarkup(<LibraryValidationMessage notice={notice} banner />);
    expect(html).toContain(CHANGES_NOT_SAVED_BANNER);
    expect(html).toContain('role="status"');
    expect(html).toContain('role="alert"');
    expect(html).toContain('Name is required.');
    expect(html).toContain('<details class="validation-detail"><summary>Developer detail</summary>');
    expect(html).not.toContain('<details open');
    expect(html.indexOf('Name is required.')).toBeLessThan(html.indexOf('$.stats[0].name'));
    const alert = html.slice(html.indexOf('role="alert"'), html.indexOf('</p>', html.indexOf('role="alert"')) + 4);
    expect(alert).toContain('Name is required.');
    expect(alert).not.toContain('$.');
  });

  it('does not invent a banner or a developer detail for a message that is already plain', () => {
    const notice = libraryValidationNotice('This stat is used by a profile, equipment item, or weapon check. Remove those references first.');
    const html = renderToStaticMarkup(<LibraryValidationMessage notice={notice} />);
    expect(html).not.toContain(CHANGES_NOT_SAVED_BANNER);
    expect(html).not.toContain('<details');
    expect(html).toContain('This stat is used by a profile');
  });

  it('marks the name, minimum, and maximum fields invalid', () => {
    const name = renderToStaticMarkup(<TextField label="Stat name" value="" onChange={() => {}} invalid errorId="library-validation-error" />);
    expect(name).toContain('field-invalid');
    expect(name).toContain('aria-invalid="true"');
    expect(name).toContain('aria-errormessage="library-validation-error"');
    const plain = renderToStaticMarkup(<TextField label="Stat name" value="Move" onChange={() => {}} />);
    expect(plain).not.toContain('field-invalid');
    expect(plain).not.toContain('aria-invalid');
    const minimum = renderToStaticMarkup(<NumberField label="Minimum" value={10} onChange={() => {}} invalid errorId="library-validation-error" />);
    const maximum = renderToStaticMarkup(<NumberField label="Maximum" value={5} onChange={() => {}} invalid errorId="library-validation-error" />);
    expect(minimum).toContain('aria-label="Minimum"');
    expect(minimum).toContain('aria-invalid="true"');
    expect(maximum).toContain('aria-label="Maximum"');
    expect(maximum).toContain('field-invalid');
  });
});
