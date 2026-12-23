import { loopFocus } from '../components/Dialog';
import { X } from 'lucide-react';
import type { RefObject } from 'react';

export default function RulesetsDrawer({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  // showModal makes the rest of the document inert and restores focus on close.
  return <dialog ref={dialog} data-theme="simulate-v2" className="sim-drawer" role="dialog"
    aria-modal="true" aria-labelledby="rulesets-title"
    onClick={event => {
      if (event.target === event.currentTarget && event.clientX < event.currentTarget.getBoundingClientRect().left)
        event.currentTarget.close();
    }}
    onKeyDown={loopFocus}>
    <header>
      <h2 id="rulesets-title">My Rulesets</h2>
      <span className="sim-tag">Private only</span>
      <button aria-label="Close My Rulesets" onClick={() => dialog.current?.close()}><X size={20}/></button>
    </header>
    <p>Mechanic Builder coming in M2</p>
  </dialog>;
}
