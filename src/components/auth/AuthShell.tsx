import Link from "next/link";
import {
  FiArrowLeft,
  FiArrowUpRight,
  FiHeart,
  FiPackage,
  FiShield,
  FiShoppingBag,
} from "react-icons/fi";
import styles from "./auth.module.css";

export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main id="main-content" className={styles.page}>
      <header className={styles.header}>
        <Link
          href="/"
          className={`display-font ${styles.logo}`}
          aria-label="MetaMart home"
        >
          Meta<span>Mart</span>
          <span className={styles.logoDot}>.</span>
        </Link>
        <Link href="/shop" className={styles.backLink}>
          <FiArrowLeft aria-hidden="true" /> Back to shopping
        </Link>
      </header>

      <div className={styles.layout}>
        <aside className={styles.story} aria-label="Your MetaMart account">
          <p className={styles.eyebrow}>
            <span /> EVERYDAY, CONSIDERED.
          </p>
          <h2>
            Good finds.
            <br />
            Great to have
            <br />
            <span>you here.</span>
          </h2>
          <p className={styles.storyCopy}>
            A little more you. A lot less everyday hassle. Make room for a
            better shopping experience.
          </p>
          <div className={styles.illustration} aria-hidden="true">
            <div className={styles.orbit} />
            <div className={styles.bag}>
              <FiShoppingBag />
              <span>MetaMart</span>
            </div>
            <div className={styles.saved}>
              <FiHeart />
              <span>Good taste. Saved.</span>
            </div>
            <div className={styles.delivery}>
              <FiPackage />
              <span>A little joy, on its way.</span>
              <FiArrowUpRight />
            </div>
            <span className={styles.sparkle}>✳</span>
          </div>
          <div className={styles.storyFooter}>
            <span>Your favorites. Your orders. Your place.</span>
            <FiArrowUpRight aria-hidden="true" />
          </div>
        </aside>

        <section className={styles.formPanel} aria-label="Your account">
          <div className={styles.formContent}>{children}</div>
          <p className={styles.security}>
            <FiShield aria-hidden="true" /> Your details stay private and
            secure.
          </p>
        </section>
      </div>

      <footer className={styles.footer}>
        <span>Thoughtful finds for everyday living.</span>
        <nav aria-label="Legal">
          <Link href="/privacy-policy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/contact">Need a hand?</Link>
        </nav>
      </footer>
    </main>
  );
}
