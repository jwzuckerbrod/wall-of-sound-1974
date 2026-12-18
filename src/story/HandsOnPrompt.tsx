import { useEffect, useState } from 'react';
import { useLearned } from '../gestures';
import { TOUCH } from '../ui/Controls';

/** How long the last line stays. */
const DONE_MS = 3500;

/**
 * The hands-on step: over the model, a fingertip shows the drag, then two show the pinch; each goes once the
 * visitor has done it. It never catches a touch or holds up Next. On a computer, a mouse's wheel stands in for the pinch.
 */
export function HandsOnPrompt() {
  const { turn, zoom } = useLearned();
  const both = turn && zoom;
  // Nothing to teach someone who arrives knowing both.
  const [gone, setGone] = useState(both);
  useEffect(() => {
    if (!both) return;
    const t = setTimeout(() => setGone(true), DONE_MS);
    return () => clearTimeout(t);
  }, [both]);
  if (gone) return null;

  const stage = both ? 'done' : turn ? 'zoom' : 'turn';
  const words = {
    turn: TOUCH ? 'Turn it with your finger' : 'Drag to turn it',
    zoom: TOUCH ? 'Now pinch to get closer' : 'Now scroll to get closer',
    done: 'You can always do this',
  }[stage];
  return (
    <div className="ho">
      <div className="ho-in" key={stage}>
        {stage !== 'done' && (
          <div className={`ho-art ho-${stage}${TOUCH ? '' : ' ho-mouse'}`} aria-hidden="true">
            {stage === 'zoom' && !TOUCH ? (
              <svg viewBox="0 0 28 44"><rect x="1.5" y="1.5" width="25" height="41" rx="12.5" /><path className="ho-wheel" d="M14 10v7" /></svg>
            ) : (
              <>
                <i />
                {stage === 'zoom' && <i />}
              </>
            )}
          </div>
        )}
        <p role="status">{words}</p>
      </div>
    </div>
  );
}
