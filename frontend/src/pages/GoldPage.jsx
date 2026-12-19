import Page from "../components/Page.jsx";
import Gold from "../components/Gold.jsx";
import GoldStats from "../components/GoldStats.jsx";
import Notes from "../components/Notes.jsx";

export default function GoldPage() {
  return (
    <Page title="Gold" subtitle="The live rate, your notes about it, and monthly statistics in one place">
      <div className="gold-layout">
        <Gold />
        <Notes
          topic="gold"
          heading="Gold notes"
          titlePlaceholder="Title, for example: Bought 8g"
          bodyPlaceholder="Price paid, shop, target price, anything you want to remember..."
        />
      </div>
      <GoldStats />
    </Page>
  );
}
