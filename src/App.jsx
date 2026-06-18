import React, { useEffect, useMemo, useRef, useState } from "react";

const DISK_COLORS = [
  ["#ff8066", "#e94d6b"],
  ["#ffc857", "#f09a45"],
  ["#70d6b6", "#35aa91"],
  ["#60b9e8", "#397fd0"],
  ["#9b8afb", "#6f5bd6"],
  ["#e984d8", "#bd55ae"],
  ["#f29b66", "#d7684a"],
];

const POLE_NAMES = ["Origin", "Waypoint", "Destination"];

function Icon({ name, size = 18 }) {
  const paths = {
    user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.7-4 3.1-6 7-6s6.3 2 7 6" /></>,
    restart: <><path d="M4 7v5h5" /><path d="M5.2 16a8 8 0 1 0 .4-9.1L4 12" /></>,
    spark: <><path d="m12 3 1.2 4.1L17 9l-3.8 1.9L12 15l-1.2-4.1L7 9l3.8-1.9L12 3Z" /><path d="m5 15 .6 2.1L8 18l-2.4.9L5 21l-.6-2.1L2 18l2.4-.9L5 15Z" /></>,
    moves: <><path d="M8 7h10l-3-3" /><path d="m18 7-3 3" /><path d="M16 17H6l3 3" /><path d="m6 17 3-3" /></>,
    clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2" /></>,
    flag: <><path d="M5 21V4" /><path d="M5 5h11l-2 3 2 3H5" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <><path d="M5 12h14" /><path d="m14 7 5 5-5 5" /></>,
    close: <><path d="m6 6 12 12" /><path d="m18 6-12 12" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function createTowers(count) {
  return [Array.from({ length: count }, (_, i) => count - i), [], []];
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function NameModal({ initialName = "", onSubmit, onClose }) {
  const [value, setValue] = useState(initialName);
  const inputRef = useRef(null);

  useEffect(() => inputRef.current?.focus(), []);

  function submit(event) {
    event.preventDefault();
    const cleanName = value.trim().replace(/\s+/g, " ");
    if (cleanName) onSubmit(cleanName.slice(0, 24));
  }

  return (
    <div className="modal-backdrop">
      <div className="name-card">
        {onClose && (
          <button className="icon-button close-button" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        )}
        <div className="mini-tower" aria-hidden="true">
          <span />
          <i className="mini-disk disk-a" />
          <i className="mini-disk disk-b" />
          <i className="mini-disk disk-c" />
        </div>
        <p className="eyebrow">Welcome, puzzle solver</p>
        <h1>{initialName ? "Change player" : "What should we call you?"}</h1>
        <p className="modal-copy">
          {initialName
            ? "Enter the name you’d like to use for this game."
            : "Every great puzzle deserves a clever mind behind it. Tell us your name to begin."}
        </p>
        <form onSubmit={submit}>
          <label htmlFor="playerName">Your name</label>
          <div className="name-input-wrap">
            <Icon name="user" />
            <input
              ref={inputRef}
              id="playerName"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="e.g. Zain"
              maxLength={24}
              autoComplete="name"
            />
          </div>
          <button className="primary-button" type="submit" disabled={!value.trim()}>
            {initialName ? "Save name" : "Begin the challenge"} <Icon name="arrow" />
          </button>
        </form>
        <p className="privacy-note">No sign-up needed. Your game stays on this device.</p>
      </div>
    </div>
  );
}

function VictoryModal({ name, moves, minimum, time, disks, onReplay, onChangeLevel }) {
  return (
    <div className="modal-backdrop">
      <div className="victory-card">
        <div className="victory-burst"><Icon name="spark" size={30} /></div>
        <p className="eyebrow">Puzzle complete</p>
        <h2>Brilliant work, {name}!</h2>
        <p>You moved all {disks} disks to the destination tower.</p>
        <div className="victory-stats">
          <div><strong>{moves}</strong><span>moves</span></div>
          <div><strong>{formatTime(time)}</strong><span>time</span></div>
          <div><strong>{moves === minimum ? "Perfect" : `+${moves - minimum}`}</strong><span>score</span></div>
        </div>
        <button className="primary-button" onClick={onReplay}><Icon name="restart" /> Play again</button>
        <button className="text-button" onClick={onChangeLevel}>Try another difficulty</button>
      </div>
    </div>
  );
}

export default function App() {
  const [name, setName] = useState("");
  const [showNameModal, setShowNameModal] = useState(true);
  const [diskCount, setDiskCount] = useState(4);
  const [towers, setTowers] = useState(() => createTowers(4));
  const [selected, setSelected] = useState(null);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [message, setMessage] = useState("Select a tower to pick up its top disk.");
  const [dragSource, setDragSource] = useState(null);
  const [movingDisk, setMovingDisk] = useState(null);
  const boardRef = useRef(null);
  const towerRefs = useRef([]);

  const minimum = 2 ** diskCount - 1;
  const progress = Math.min(100, (towers[2].length / diskCount) * 100);

  useEffect(() => {
    if (!started || won) return undefined;
    const timer = window.setInterval(() => setSeconds((current) => current + 1), 1000);
    return () => window.clearInterval(timer);
  }, [started, won]);

  function resetGame(count = diskCount) {
    setDiskCount(count);
    setTowers(createTowers(count));
    setSelected(null);
    setMoves(0);
    setSeconds(0);
    setStarted(false);
    setWon(false);
    setMovingDisk(null);
    setMessage("Select a tower to pick up its top disk.");
  }

  function attemptMove(from, to) {
    if (movingDisk) return;
    if (from === null || from === to || towers[from].length === 0) {
      setSelected(null);
      return;
    }
    const disk = towers[from][towers[from].length - 1];
    const targetDisk = towers[to][towers[to].length - 1];
    if (targetDisk && targetDisk < disk) {
      setMessage("A larger disk can’t rest on a smaller one. Try another tower.");
      setSelected(from);
      return;
    }
    const next = towers.map((tower) => [...tower]);
    next[from].pop();
    next[to].push(disk);
    const nextMoves = moves + 1;

    const boardRect = boardRef.current?.getBoundingClientRect();
    const sourceDiskRect = towerRefs.current[from]?.querySelector(".top-disk")?.getBoundingClientRect();
    const targetTowerRect = towerRefs.current[to]?.getBoundingClientRect();

    if (boardRect && sourceDiskRect && targetTowerRect) {
      const startX = sourceDiskRect.left - boardRect.left;
      const startY = sourceDiskRect.top - boardRect.top;
      const endX = targetTowerRect.left - boardRect.left + (targetTowerRect.width - sourceDiskRect.width) / 2;
      const endY = startY + ((towers[from].length - 1) - towers[to].length) * 30;
      const liftY = Math.max(38, Math.min(startY, endY) - 72);

      setMovingDisk({
        disk,
        from,
        next,
        nextMoves,
        startX,
        startY,
        endX,
        endY,
        liftY,
        width: sourceDiskRect.width,
      });
    } else {
      finishMove({ next, nextMoves });
    }

    setSelected(null);
    setStarted(true);
    setMessage(`Disk ${disk} is on the move...`);
  }

  function finishMove(move = movingDisk) {
    if (!move) return;
    setTowers(move.next);
    setMoves(move.nextMoves);
    setMovingDisk(null);
    setMessage(`Nice move, ${name}! Keep building on the destination.`);
    if (move.next[2].length === diskCount) {
      setWon(true);
      setMessage("Puzzle complete!");
    }
  }

  function handleTowerClick(index) {
    if (won || movingDisk) return;
    if (selected === null) {
      if (!towers[index].length) {
        setMessage("That tower is empty. Choose a tower with a disk.");
        return;
      }
      setSelected(index);
      setMessage(`Disk ${towers[index][towers[index].length - 1]} selected. Choose its destination.`);
    } else {
      attemptMove(selected, index);
    }
  }

  function handleDrop(event, target) {
    event.preventDefault();
    if (dragSource !== null) attemptMove(dragSource, target);
    setDragSource(null);
  }

  const efficiency = useMemo(() => {
    if (!moves) return 100;
    return Math.min(100, Math.round((minimum / moves) * 100));
  }, [minimum, moves]);

  return (
    <main className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="topbar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); resetGame(); }}>
          <span className="brand-mark"><i /><i /><i /></span>
          <span>Tower <b>of</b> Hanoi</span>
        </a>
        {name && (
          <div className="player-area">
            <span className="greeting">Good luck, <strong>{name}</strong></span>
            <button className="avatar" onClick={() => setShowNameModal(true)} aria-label="Change player name">
              {name.charAt(0).toUpperCase()}
            </button>
          </div>
        )}
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow"><Icon name="spark" size={15} /> Ancient puzzle · timeless challenge</p>
          <h1>Move with <em>patience.</em><br />Solve with purpose.</h1>
        </div>
        <p className="hero-copy">
          {name ? `${name}, your mission is simple:` : "Your mission is simple:"} move the entire tower to the final peg, one disk at a time. Smaller disks always stay on top.
        </p>
      </section>

      <section className="game-layout">
        <aside className="control-panel">
          <div className="panel-heading">
            <span>Game setup</span>
            <button className="icon-button" onClick={() => resetGame()} title="Restart game"><Icon name="restart" /></button>
          </div>
          <div className="control-section">
            <label>Number of disks <strong>{diskCount}</strong></label>
            <input
              className="disk-slider"
              type="range"
              min="1"
              max="7"
              value={diskCount}
              onChange={(event) => resetGame(Number(event.target.value))}
              style={{ "--range-progress": `${((diskCount - 1) / 6) * 100}%` }}
              aria-label="Number of disks"
            />
            <div className="range-labels"><span>1<br /><small>Easy</small></span><span>7<br /><small>Expert</small></span></div>
          </div>
          <div className="control-section stats-list">
            <div><span className="stat-icon coral"><Icon name="moves" /></span><span><small>Moves made</small><strong>{moves}</strong></span></div>
            <div><span className="stat-icon blue"><Icon name="flag" /></span><span><small>Optimal solution</small><strong>{minimum} moves</strong></span></div>
            <div><span className="stat-icon gold"><Icon name="clock" /></span><span><small>Time elapsed</small><strong>{formatTime(seconds)}</strong></span></div>
          </div>
          <div className="tip-card">
            <Icon name="spark" />
            <div><strong>A little wisdom</strong><p>Move only one disk at a time. No larger disk may sit on a smaller one.</p></div>
          </div>
        </aside>

        <section className="board-card">
          <div className="board-top">
            <div>
              <span className="status-dot" />
              <strong>{won ? "Challenge complete" : started ? "Puzzle in progress" : "Ready when you are"}</strong>
            </div>
            <span>{diskCount} {diskCount === 1 ? "disk" : "disks"} · {minimum} minimum moves</span>
          </div>

          <div className={`game-board ${movingDisk ? "is-animating" : ""}`} ref={boardRef}>
            {towers.map((tower, towerIndex) => (
              <button
                className={`tower ${selected === towerIndex ? "selected" : ""}`}
                key={towerIndex}
                ref={(element) => { towerRefs.current[towerIndex] = element; }}
                onClick={() => handleTowerClick(towerIndex)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => handleDrop(event, towerIndex)}
                aria-label={`${POLE_NAMES[towerIndex]} tower with ${tower.length} disks`}
              >
                <span className="pole-label"><b>0{towerIndex + 1}</b>{POLE_NAMES[towerIndex]}</span>
                <span className="pole" />
                <span className="base" />
                <span className="disk-stack">
                  {tower.map((disk, diskIndex) => {
                    const isTop = diskIndex === tower.length - 1;
                    return (
                      <span
                        className={`disk ${isTop ? "top-disk" : ""} ${movingDisk?.from === towerIndex && isTop ? "disk-leaving" : ""}`}
                        key={disk}
                        draggable={isTop && !movingDisk}
                        onDragStart={(event) => {
                          event.stopPropagation();
                          setDragSource(towerIndex);
                          event.dataTransfer.effectAllowed = "move";
                        }}
                        onDragEnd={() => setDragSource(null)}
                        style={{
                          "--disk-width": `${30 + disk * 9}%`,
                          "--disk-top": `${diskIndex * 30}px`,
                          "--disk-color-a": DISK_COLORS[(disk - 1) % DISK_COLORS.length][0],
                          "--disk-color-b": DISK_COLORS[(disk - 1) % DISK_COLORS.length][1],
                        }}
                      >
                        <i>{disk}</i>
                      </span>
                    );
                  })}
                </span>
              </button>
            ))}
            {movingDisk && (
              <span
                className="moving-disk"
                onAnimationEnd={() => finishMove()}
                style={{
                  "--move-start-x": `${movingDisk.startX}px`,
                  "--move-start-y": `${movingDisk.startY}px`,
                  "--move-end-x": `${movingDisk.endX}px`,
                  "--move-end-y": `${movingDisk.endY}px`,
                  "--move-lift-y": `${movingDisk.liftY}px`,
                  "--moving-width": `${movingDisk.width}px`,
                  "--disk-color-a": DISK_COLORS[(movingDisk.disk - 1) % DISK_COLORS.length][0],
                  "--disk-color-b": DISK_COLORS[(movingDisk.disk - 1) % DISK_COLORS.length][1],
                }}
              >
                <i>{movingDisk.disk}</i>
              </span>
            )}
          </div>

          <div className="board-footer">
            <div className="message"><span><Icon name={message.includes("can’t") ? "close" : "check"} size={15} /></span>{message}</div>
            <div className="progress-wrap">
              <div><span>Destination progress</span><strong>{Math.round(progress)}%</strong></div>
              <div className="progress-track"><i style={{ width: `${progress}%` }} /></div>
            </div>
          </div>
        </section>
      </section>

      <footer>
        <p>Crafted for curious minds <span>·</span> Strategy over speed</p>
        <p className="efficiency">Current efficiency: <strong>{efficiency}%</strong></p>
      </footer>

      {showNameModal && (
        <NameModal
          initialName={name}
          onClose={name ? () => setShowNameModal(false) : undefined}
          onSubmit={(newName) => {
            setName(newName);
            setShowNameModal(false);
            setMessage(`Welcome, ${newName}. Select a tower to begin.`);
          }}
        />
      )}
      {won && (
        <VictoryModal
          name={name}
          moves={moves}
          minimum={minimum}
          time={seconds}
          disks={diskCount}
          onReplay={() => resetGame()}
          onChangeLevel={() => {
            resetGame(diskCount === 7 ? 4 : diskCount + 1);
          }}
        />
      )}
    </main>
  );
}
