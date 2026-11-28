import React from "react";
import { FaApple } from "react-icons/fa";
function App() {

  return (
    <div className="app bg-zinc-900 w-full h-screen flex flex-col items-center justify-center">
       <FaApple color="white" size={100} />
      <h1 className="text-[2rem] lg:text-[5rem] md:text-[5rem] text-zinc-700 font-semibold font-sf-bold tracking-tight selection:text-yellow-300">
       APPLE
      </h1>
    </div>
  );
}

export default App;
