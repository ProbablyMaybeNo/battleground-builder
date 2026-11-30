import FormError from './FormError';
import { CHANGES_NOT_SAVED_BANNER, type LibraryValidationNotice } from '../simulation/contentValidationCopy';

export const LIBRARY_VALIDATION_ERROR_ID = 'library-validation-error';

/** Friendly library validation copy, with the raw path kept in a collapsed detail. */
export default function LibraryValidationMessage({ notice, attempt = 0, banner = false }: { notice: LibraryValidationNotice; attempt?: number; banner?: boolean }) {
  if (!notice.message) return null;
  return <>
    {banner && <p className="hint validation-banner" role="status">{CHANGES_NOT_SAVED_BANNER}</p>}
    <FormError id={LIBRARY_VALIDATION_ERROR_ID} message={notice.message} attempt={attempt} />
    {notice.detail ? <details className="validation-detail"><summary>Developer detail</summary><p>{notice.detail}</p></details> : null}
  </>;
}
