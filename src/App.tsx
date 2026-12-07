import "./App.css";
import { deck, getCardFilename } from "./cards";

function App() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4 p-8">
      {deck.map((card) => (
        <img key={getCardFilename(card)} src={getCardFilename(card)} className="w-full h-auto" />
      ))}
    </div>
  );
}

export default App;
