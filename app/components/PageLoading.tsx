import Footer from "./Footer";
import Navbar from "./Navbar";
import shared from "./shared.module.css";

// Suspense fallback for pages that read their URL params (product, category, order detail),
// so the shared navigation shell stays instant while the URL-specific content streams in.
export default function PageLoading() {
  return (
    <div className={shared.page}>
      <Navbar />
      <main className={shared.loading} aria-busy="true">Memuat...</main>
      <Footer />
    </div>
  );
}
