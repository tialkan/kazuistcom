import type { EstimatedPageNumbers, PageNumberEstimator } from 'docx';
import { estimatePageNumbersWith } from 'docx/layout';

/**
 * Page numbers worked out here, so Word shows the table of contents as written and asks nothing on opening.
 * They are estimates. When the layout engine cannot cope with a document the numbers stay blank, still
 * without the question.
 */
export function sayfaTahmini(): { tahminci: PageNumberEstimator; sonuc: () => EstimatedPageNumbers | null } {
  let son: EstimatedPageNumbers | null = null;
  const ic = estimatePageNumbersWith({ guess: true });
  const tahminci: PageNumberEstimator = Object.assign(
    (...a: Parameters<PageNumberEstimator>) => {
      try {
        son = ic(...a);
      } catch {
        son = { bookmarks: new Map() };
      }
      return son;
    },
    ic.listNumbers ? { listNumbers: ic.listNumbers } : {},
  );
  return { tahminci, sonuc: () => son };
}
