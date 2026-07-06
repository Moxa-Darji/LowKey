import logoPng from '../logo.png';

interface FooterProps {
  setCurrentPage: (page: 'home' | 'login' | 'register' | 'setup' | 'dashboard') => void;
  currentUser: any;
  onLinkClick: (page: string) => void;
}

export default function Footer({ setCurrentPage, currentUser, onLinkClick }: FooterProps) {
  return (
    <footer className="w-full bg-[#04060d] border-t border-white/[0.04] pt-16 pb-12 mt-20 relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-10 pb-12 border-b border-white/[0.04]">
          {/* Brand Col */}
          <div className="md:col-span-2 lg:col-span-2">
            <div 
              onClick={() => setCurrentPage(currentUser ? 'dashboard' : 'home')}
              className="flex items-center gap-2.5 cursor-pointer group mb-5"
              id="footer-logo"
            >
              <img src={logoPng} alt="Lowkey Logo" className="w-8 h-8 object-contain group-hover:scale-105 transition-transform duration-300" referrerPolicy="no-referrer" />
              <span className="font-display font-semibold text-lg text-white tracking-wide group-hover:text-brand-green transition-colors duration-300">
                Lowkey
              </span>
            </div>
            <p className="text-gray-400 text-sm max-w-sm leading-relaxed">
              Compliance monitoring that keeps your data — quietly and continuously. We ensure your sensitive credentials and files never slip through the cracks.
            </p>
          </div>

          {/* Links: Product */}
          <div>
            <h4 className="text-white font-semibold text-xs uppercase tracking-wider mb-4 font-mono">Product</h4>
            <ul className="space-y-3">
              <li>
                <a href="#features" className="text-gray-400 hover:text-brand-green text-sm transition-colors duration-200" id="footer-link-features">
                  Features
                </a>
              </li>
              <li>
                <span onClick={() => onLinkClick('download')} className="text-gray-400 hover:text-brand-green text-sm cursor-pointer transition-colors duration-200" id="footer-link-download">
                  Download
                </span>
              </li>
            </ul>
          </div>

          {/* Links: Company */}
          <div>
            <h4 className="text-white font-semibold text-xs uppercase tracking-wider mb-4 font-mono">Company</h4>
            <ul className="space-y-3">
              <li>
                <span onClick={() => onLinkClick('about')} className="text-gray-400 hover:text-brand-green text-sm cursor-pointer transition-colors duration-200" id="footer-link-about">
                  About
                </span>
              </li>
              <li>
                <span onClick={() => onLinkClick('contact')} className="text-gray-400 hover:text-brand-green text-sm cursor-pointer transition-colors duration-200" id="footer-link-contact">
                  Contact
                </span>
              </li>
            </ul>
          </div>

          {/* Links: Legal */}
          <div>
            <h4 className="text-white font-semibold text-xs uppercase tracking-wider mb-4 font-mono">Legal</h4>
            <ul className="space-y-3">
              <li>
                <span onClick={() => onLinkClick('privacy')} className="text-gray-400 hover:text-brand-green text-sm cursor-pointer transition-colors duration-200" id="footer-link-privacy">
                  Privacy
                </span>
              </li>
              <li>
                <span onClick={() => onLinkClick('terms')} className="text-gray-400 hover:text-brand-green text-sm cursor-pointer transition-colors duration-200" id="footer-link-terms">
                  Terms
                </span>
              </li>
              <li>
                <span onClick={() => onLinkClick('security')} className="text-gray-400 hover:text-brand-green text-sm cursor-pointer transition-colors duration-200" id="footer-link-security">
                  Security
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 text-xs text-gray-500 font-mono">
          <p id="footer-copyright">
            © 2026 Lowkey. All rights reserved.
          </p>
          <p id="footer-tagline">
            Built for teams who take compliance seriously.
          </p>
        </div>
      </div>
    </footer>
  );
}
