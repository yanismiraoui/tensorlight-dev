import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import type { Part } from '../data/gpus'
import { Gloss } from './Gloss'

export default function DeepDive({ part, onClose }: { part: Part | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {part && (
        <>
          <motion.div
            className="drawer__scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="drawer panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 36 }}
            role="dialog"
            aria-label={part.name}
          >
            <button className="drawer__close mono" onClick={onClose} aria-label="Close">
              CLOSE ✕
            </button>
            <span className="eyebrow">Deep dive</span>
            <h2 className="drawer__title" data-toc-skip>{part.name}</h2>

            <div className="drawer__facts">
              {part.facts.map((f) => (
                <div className="drawer__fact" key={f.k}>
                  <span className="mono drawer__fact-k">{f.k}</span>
                  <span className="drawer__fact-v">{f.v}</span>
                </div>
              ))}
            </div>

            <div className="drawer__body">
              {part.deep.map((p, i) => (
                <p key={i}>
                  <Gloss>{p}</Gloss>
                </p>
              ))}
            </div>

            {part.more && (
              <Link className="btn" to={part.more} onClick={onClose}>
                Go deeper →
              </Link>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
