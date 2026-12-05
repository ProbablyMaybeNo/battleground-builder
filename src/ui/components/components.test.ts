import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { loopIndex } from './Dialog';
import { Button, Checkbox, Dialog, Field, InlineMessage, ListRow, Meter, Panel, Select, Switch, Tab, Toast } from './index';

const html = renderToStaticMarkup;
const noop = () => {};

describe('shared components', () => {
  it('buttons default to a non-submitting secondary', () => {
    expect(html(h(Button, null, 'Go'))).toBe('<button type="button" class="ui-button ui-button-secondary ">Go</button>');
  });

  it('fields and selects tie their label, help and error to the control', () => {
    const field = html(h(Field, { label: 'Name', id: 'n', help: 'Shown in lists', error: 'Give this a name' }));
    expect(field).toContain('<label for="n">Name</label>');
    expect(field).toContain('aria-invalid="true"');
    expect(field).toContain('aria-describedby="n-help n-error"');
    expect(html(h(Select, { label: 'Kind', id: 'k' }, h('option', null, 'A')))).toContain('<select id="k">');
    expect(html(h(Checkbox, { label: 'Agree' }))).toContain('type="checkbox"');
  });

  it('switches, tabs and rows expose their state without colour', () => {
    const off = html(h(Switch, { label: 'Texture', checked: false, onChange: noop, disabled: true, reason: 'Clean display is on' }));
    expect(off).toContain('aria-checked="false"');
    expect(off).toContain('>Off<');
    expect(off).toContain('Clean display is on');
    const tab = html(h(Tab, { selected: true, hotkey: 2 }, 'Library'));
    expect(tab).toContain('aria-selected="true"');
    expect(tab).toContain('aria-keyshortcuts="Control+2"');
    expect(html(h(ListRow, { title: 'Health', selected: true }))).toContain('aria-pressed="true"');
  });

  it('panels, messages, toasts, dialogs and meters carry names and roles', () => {
    expect(html(h(Panel, { title: 'Units', variant: 'nav', children: 'x' }))).toContain('ui-panel-nav');
    expect(html(h(InlineMessage, { tone: 'error', children: 'No' }))).toContain('role="alert"');
    expect(html(h(Toast, { tone: 'success', onDismiss: noop, children: 'Saved' }))).toContain('role="status"');
    expect(html(h(Dialog, { open: false, title: 'Sure?', onClose: noop, children: 'x' }))).toContain('<h2');
    expect(html(h(Meter, { label: 'Supply used', value: 7, max: 10 }))).toContain('aria-valuetext="7 / 10"');
  });

  it('dialogs loop Tab from the last control to the first and Shift+Tab back', () => {
    expect(loopIndex(3, 2, false)).toBe(0);
    expect(loopIndex(3, 0, true)).toBe(2);
    expect(loopIndex(3, 1, false)).toBeNull();
    expect(loopIndex(3, 1, true)).toBeNull();
    expect(loopIndex(3, -1, false)).toBe(0);
    expect(loopIndex(3, -1, true)).toBe(2);
    expect(loopIndex(1, 0, false)).toBe(0);
    expect(loopIndex(0, -1, false)).toBeNull();
  });
});
