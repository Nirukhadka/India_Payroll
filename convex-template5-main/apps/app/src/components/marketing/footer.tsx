import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-5">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
                IP
              </span>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                IndiaPay
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600">
              Enterprise Indian Payroll, HRMS, Attendance, Leave, and Employee
              Self-Service in one connected platform.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Product
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/platform" className="hover:text-blue-600">
                  Platform
                </Link>
              </li>
              <li>
                <Link href="/features" className="hover:text-blue-600">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/solutions" className="hover:text-blue-600">
                  Solutions
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-blue-600">
                  Pricing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Company &amp; Resources
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="hover:text-blue-600">
                  About IndiaPay
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-blue-600">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-blue-600">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/talk-to-us" className="hover:text-blue-600">
                  Talk to Us
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Account &amp; Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/en/login" className="hover:text-blue-600">
                  Login
                </Link>
              </li>
              <li>
                <Link href="/#security" className="hover:text-blue-600">
                  Security
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-blue-600">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-blue-600">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} IndiaPay. All rights reserved.</p>
          <p>Enterprise Indian Payroll &amp; Workforce Management</p>
        </div>
      </div>
    </footer>
  );
}
