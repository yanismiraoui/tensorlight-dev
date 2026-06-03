export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__brand display">
          TENSORLIGHT<span className="footer__brand-sub mono"> // AI GPU FIELD GUIDE</span>
        </div>
        <p className="footer__note">An interactive teardown of the GPUs behind modern AI.</p>
        <div className="footer__meta mono">
          <span>NVIDIA · AMD</span>
          <span>Ampere → Blackwell · CDNA 3</span>
          <span>{new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  )
}
