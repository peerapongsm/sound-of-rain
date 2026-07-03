import Link from "next/link";
import SoundOfRainApp from "@/components/SoundOfRainApp";

export default function HomePage() {
  return (
    <>
      <header className="app-header">
        <h1>เสียงฝนเมืองไทย</h1>
        <p>ฝนตกหลังคาสังกะสี สังเคราะห์สดในเครื่องคุณ ไม่มีไฟล์เสียง</p>
        <div className="nav-buttons">
          <Link href="/method/" className="btn btn-outline">
            เสียงนี้ทำยังไง?
          </Link>
        </div>
      </header>
      <main>
        <SoundOfRainApp />
      </main>
      <footer className="app-footer">
        <p>เสียงฝนเมืองไทย · สังเคราะห์สดด้วย Web Audio API</p>
      </footer>
    </>
  );
}
