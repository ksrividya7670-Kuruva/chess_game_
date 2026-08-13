import React, { useState, useEffect } from 'react';
import './App.css';

// I need to set up the board first. 8x8 grid.
const initialBoard = [
  ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
  ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
  ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
];

// Mapping letters to chess pieces
const pieceSymbols = {
  'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚', 'p': '♟',
  'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔', 'P': '♙'
};

function App() {
  const [board, setBoard] = useState(initialBoard);
  const [turn, setTurn] = useState('white');
  const [selected, setSelected] = useState(null);
  
  // Need this to show where pieces can move
  const [legalMoves, setLegalMoves] = useState([]);
  
  // Keep track of moves for the list
  const [moves, setMoves] = useState([]);
  
  // Timers
  const [whiteTimer, setWhiteTimer] = useState(600);
  const [blackTimer, setBlackTimer] = useState(600);
  const [gameOver, setGameOver] = useState('');
  
  // To allow undoing moves later
  const [history, setHistory] = useState([]);
  
  // Captured pieces array
  const [whiteCaptured, setWhiteCaptured] = useState([]);
  const [blackCaptured, setBlackCaptured] = useState([]);

  // Did kings or rooks move? Need this for castling
  const [castlingRights, setCastlingRights] = useState([false, false, false, false, false, false]);
  
  // Track en passant target
  const [enPassantTarget, setEnPassantTarget] = useState(null);

  // Timer interval stuff
  useEffect(() => {
    if (gameOver) return;
    const interval = setInterval(() => {
      if (turn === 'white') {
        setWhiteTimer(prev => {
          if (prev <= 1) setGameOver('Black wins on time!');
          return prev - 1;
        });
      } else {
        setBlackTimer(prev => {
          if (prev <= 1) setGameOver('White wins on time!');
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(interval); // cleanup function
  }, [turn, gameOver]);

  // Helper functions to check color
  const isWhite = (p) => p && p === p.toUpperCase();
  const isBlack = (p) => p && p === p.toLowerCase();

  // HUGE FUNCTION: gets raw moves for a piece ignoring check
  const getMovesForPiece = (b, r, c, piece, currentEnPassant) => {
    const moves = [];
    const type = piece.toLowerCase();
    
    // console.log("Getting moves for:", piece, "at", r, c);
    
    if (type === 'p') {
      const dir = isWhite(piece) ? -1 : 1;
      const startRow = isWhite(piece) ? 6 : 1;
      
      // Basic forward move
      if (r + dir >= 0 && r + dir < 8 && b[r + dir][c] === '') {
        moves.push([r + dir, c]);
        // First move can be 2 squares! Took me a while to remember this
        if (r === startRow && b[r + dir * 2][c] === '') {
          moves.push([r + dir * 2, c]);
        }
      }
      
      // Capturing diagonally
      if (r + dir >= 0 && r + dir < 8) {
        if (c - 1 >= 0 && b[r + dir][c - 1] !== '' && isWhite(piece) !== isWhite(b[r + dir][c - 1])) {
          moves.push([r + dir, c - 1]);
        }
        if (c + 1 < 8 && b[r + dir][c + 1] !== '' && isWhite(piece) !== isWhite(b[r + dir][c + 1])) {
          moves.push([r + dir, c + 1]);
        }
        
        // En Passant check
        if (currentEnPassant) {
          if (r + dir === currentEnPassant[0] && c - 1 === currentEnPassant[1]) moves.push([r + dir, c - 1]);
          if (r + dir === currentEnPassant[0] && c + 1 === currentEnPassant[1]) moves.push([r + dir, c + 1]);
        }
      }
    } else if (type === 'n') {
      // Knights move in an L shape. Hardcoding the combinations...
      const knightMoves = [[-2,-1], [-2,1], [-1,-2], [-1,2], [1,-2], [1,2], [2,-1], [2,1]];
      for (let i = 0; i < knightMoves.length; i++) {
        const nr = r + knightMoves[i][0];
        const nc = c + knightMoves[i][1];
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const target = b[nr][nc];
          if (target === '' || isWhite(piece) !== isWhite(target)) {
            moves.push([nr, nc]);
          }
        }
      }
    } else if (type === 'k') {
      // King moves 1 square any direction
      const kingMoves = [[0,1], [0,-1], [1,0], [-1,0], [1,1], [1,-1], [-1,1], [-1,-1]];
      for (let i = 0; i < kingMoves.length; i++) {
        const nr = r + kingMoves[i][0];
        const nc = c + kingMoves[i][1];
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const target = b[nr][nc];
          if (target === '' || isWhite(piece) !== isWhite(target)) {
            moves.push([nr, nc]);
          }
        }
      }
    } else {
      // Rooks, Bishops, Queens are sliding pieces
      let dirs = [];
      if (type === 'r') dirs = [[0,1], [0,-1], [1,0], [-1,0]];
      if (type === 'b') dirs = [[1,1], [1,-1], [-1,1], [-1,-1]];
      if (type === 'q') dirs = [[0,1], [0,-1], [1,0], [-1,0], [1,1], [1,-1], [-1,1], [-1,-1]];
      
      for (let i = 0; i < dirs.length; i++) {
        let nr = r + dirs[i][0];
        let nc = c + dirs[i][1];
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const target = b[nr][nc];
          if (target === '') {
            moves.push([nr, nc]);
          } else {
            // Stop sliding if we hit a piece. If enemy, we can capture it.
            if (isWhite(piece) !== isWhite(target)) moves.push([nr, nc]);
            break;
          }
          nr += dirs[i][0];
          nc += dirs[i][1];
        }
      }
    }
    return moves;
  };

  // Very important: is the king under attack right now?
  const isKingInCheck = (b, color) => {
    let kingR = -1, kingC = -1;
    // Step 1: Find the king first
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const p = b[i][j];
        if (p !== '' && p.toLowerCase() === 'k' && (color === 'white' ? isWhite(p) : isBlack(p))) {
          kingR = i; kingC = j;
        }
      }
    }
    
    // console.log("King position for", color, "is", kingR, kingC);
    
    // Step 2: Look at every enemy piece and see if they can hit the king
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const p = b[i][j];
        if (p !== '' && (color === 'white' ? isBlack(p) : isWhite(p))) {
          // ignore en passant here because en passant doesn't capture kings
          const enemyMoves = getMovesForPiece(b, i, j, p, null); 
          for (let m = 0; m < enemyMoves.length; m++) {
            if (enemyMoves[m][0] === kingR && enemyMoves[m][1] === kingC) {
              // console.log("CHECK DETECTED!");
              return true;
            }
          }
        }
      }
    }
    return false;
  };

  // We only want moves that don't put OUR king in check
  const getFullLegalMoves = (b, r, c, piece, currentCastling, currentEnPassant) => {
    const rawMoves = getMovesForPiece(b, r, c, piece, currentEnPassant);
    const safeMoves = [];
    const myColor = isWhite(piece) ? 'white' : 'black';

    // Need to test every single move on a fake board to see if it's safe
    for (let i = 0; i < rawMoves.length; i++) {
      const move = rawMoves[i];
      // copy board so we don't ruin the real one
      const tempBoard = b.map(row => [...row]);
      tempBoard[move[0]][move[1]] = piece;
      tempBoard[r][c] = '';
      
      // If it's an en passant capture, we have to remove the pawn manually in our test
      if (piece.toLowerCase() === 'p' && c !== move[1] && b[move[0]][move[1]] === '') {
        tempBoard[r][move[1]] = ''; 
      }
      
      if (!isKingInCheck(tempBoard, myColor)) {
        safeMoves.push(move);
      }
    }

    // Castling logic (this took forever to get right)
    if (piece.toLowerCase() === 'k' && !isKingInCheck(b, myColor)) {
      const row = isWhite(piece) ? 7 : 0;
      const kMoved = isWhite(piece) ? currentCastling[0] : currentCastling[3];
      const qRookMoved = isWhite(piece) ? currentCastling[1] : currentCastling[4];
      const kRookMoved = isWhite(piece) ? currentCastling[2] : currentCastling[5];
      
      if (!kMoved) {
        // kingside castle
        if (!kRookMoved && b[row][5] === '' && b[row][6] === '') {
          let safe = true;
          // check if squares we pass through are attacked
          for (let col = 5; col <= 6; col++) {
            const tBoard = b.map(row => [...row]);
            tBoard[row][col] = piece;
            tBoard[r][c] = '';
            if (isKingInCheck(tBoard, myColor)) safe = false;
          }
          if (safe) safeMoves.push([row, 6]);
        }
        // queenside castle
        if (!qRookMoved && b[row][1] === '' && b[row][2] === '' && b[row][3] === '') {
          let safe = true;
          for (let col = 2; col <= 3; col++) {
            const tBoard = b.map(row => [...row]);
            tBoard[row][col] = piece;
            tBoard[r][c] = '';
            if (isKingInCheck(tBoard, myColor)) safe = false;
          }
          if (safe) safeMoves.push([row, 2]);
        }
      }
    }

    return safeMoves;
  };

  const handleUndo = () => {
    // console.log("Undoing move...");
    if (history.length === 0 || gameOver) return;
    const lastState = history[history.length - 1];
    setBoard(lastState.board);
    setTurn(lastState.turn);
    setMoves(lastState.moves);
    setWhiteTimer(lastState.whiteTimer);
    setBlackTimer(lastState.blackTimer);
    setWhiteCaptured(lastState.whiteCaptured);
    setBlackCaptured(lastState.blackCaptured);
    setCastlingRights(lastState.castlingRights);
    setEnPassantTarget(lastState.enPassantTarget);
    setHistory(history.slice(0, -1)); // remove last state
    setSelected(null);
    setLegalMoves([]);
  };

  // Main click handler for the board
  const handleSquareClick = (r, c) => {
    if (gameOver) return;
    
    const piece = board[r][c];
    
    if (selected) {
      const [sr, sc] = selected;
      
      // Clicked our own piece again? Just re-select it
      if (piece && ((turn === 'white' && isWhite(piece)) || (turn === 'black' && isBlack(piece)))) {
        setSelected([r, c]);
        setLegalMoves(getFullLegalMoves(board, r, c, piece, castlingRights, enPassantTarget));
        return;
      }
      
      // Is the square we clicked in our legal moves array?
      const isLegal = legalMoves.some(m => m[0] === r && m[1] === c);
      if (isLegal) {
        // Save the old state for the Undo button before we change anything!
        setHistory([...history, {
          board: board.map(row => [...row]),
          turn,
          moves: [...moves],
          whiteTimer,
          blackTimer,
          whiteCaptured: [...whiteCaptured],
          blackCaptured: [...blackCaptured],
          castlingRights: [...castlingRights],
          enPassantTarget: enPassantTarget ? [...enPassantTarget] : null
        }]);

        const p = board[sr][sc];
        const newBoard = board.map(row => [...row]);
        newBoard[r][c] = p;
        newBoard[sr][sc] = '';
        
        let newWhiteCap = [...whiteCaptured];
        let newBlackCap = [...blackCaptured];
        let capStr = '';
        
        // Normal capture
        if (board[r][c] !== '') {
          capStr = 'x';
          if (isWhite(p)) newWhiteCap.push(board[r][c]);
          else newBlackCap.push(board[r][c]);
        }

        // En passant capture logic
        if (p.toLowerCase() === 'p' && c !== sc && board[r][c] === '') {
          capStr = 'x';
          const capturedPawn = newBoard[sr][c]; // pawn is actually below/above the square we moved to
          if (isWhite(p)) newWhiteCap.push(capturedPawn);
          else newBlackCap.push(capturedPawn);
          newBoard[sr][c] = ''; 
        }

        // Update en passant target for NEXT turn
        let newEp = null;
        if (p.toLowerCase() === 'p' && Math.abs(r - sr) === 2) {
          // Target square is right behind the pawn
          newEp = [(r + sr) / 2, c];
        }
        
        // Pawn promotion - using simple prompt for now
        let promStr = '';
        if (p.toLowerCase() === 'p' && (r === 0 || r === 7)) {
          let promChoice = prompt("Promote pawn! Choose Q, R, B, or N:", "Q");
          if (!promChoice || !['Q','R','B','N'].includes(promChoice.toUpperCase())) promChoice = 'Q';
          newBoard[r][c] = turn === 'white' ? promChoice.toUpperCase() : promChoice.toLowerCase();
          promStr = '=' + promChoice.toUpperCase();
        }

        // Handle the castling moves (moving the rook manually)
        let castleStr = '';
        let newCastling = [...castlingRights];
        if (p.toLowerCase() === 'k') {
          // King moved, disable castling
          if (isWhite(p)) newCastling[0] = true;
          else newCastling[3] = true;
          
          if (c - sc === 2) {
            // Kingside castling
            newBoard[r][5] = newBoard[r][7];
            newBoard[r][7] = '';
            castleStr = 'O-O';
          } else if (sc - c === 2) {
            // Queenside castling
            newBoard[r][3] = newBoard[r][0];
            newBoard[r][0] = '';
            castleStr = 'O-O-O';
          }
        }
        // If rook moved, disable that specific side's castling
        if (p.toLowerCase() === 'r') {
          if (isWhite(p)) {
            if (sc === 0) newCastling[1] = true;
            if (sc === 7) newCastling[2] = true;
          } else {
            if (sc === 0) newCastling[4] = true;
            if (sc === 7) newCastling[5] = true;
          }
        }
        
        // Create standard algebraic notation string (e.g., Nf3)
        const file = String.fromCharCode(97 + c);
        const rank = 8 - r;
        const originFile = String.fromCharCode(97 + sc);
        
        let moveStr = castleStr;
        if (!castleStr) {
          let pieceName = p.toUpperCase();
          if (pieceName === 'P') {
            moveStr = capStr ? `${originFile}x${file}${rank}${promStr}` : `${file}${rank}${promStr}`;
          } else {
            moveStr = `${pieceName}${capStr}${file}${rank}`;
          }
        }
        
        // Check for check or checkmate!
        const nextTurn = turn === 'white' ? 'black' : 'white';
        let isCheck = isKingInCheck(newBoard, nextTurn);
        
        let hasAnyMoves = false;
        // See if opponent has ANY legal moves left
        for (let i = 0; i < 8; i++) {
          for (let j = 0; j < 8; j++) {
            const tempP = newBoard[i][j];
            if (tempP !== '' && (nextTurn === 'white' ? isWhite(tempP) : isBlack(tempP))) {
              if (getFullLegalMoves(newBoard, i, j, tempP, newCastling, newEp).length > 0) {
                hasAnyMoves = true;
              }
            }
          }
        }
        
        if (isCheck && !hasAnyMoves) {
          moveStr += '#';
          // console.log("CHECKMATE!");
          setGameOver(`${turn === 'white' ? 'White' : 'Black'} wins by Checkmate!`);
        } else if (!isCheck && !hasAnyMoves) {
          setGameOver('Stalemate! Draw game.');
        } else if (isCheck) {
          moveStr += '+';
        }
        
        // Finally, update everything
        setMoves([...moves, moveStr]);
        setBoard(newBoard);
        setTurn(nextTurn);
        setSelected(null);
        setLegalMoves([]);
        setWhiteCaptured(newWhiteCap);
        setBlackCaptured(newBlackCap);
        setCastlingRights(newCastling);
        setEnPassantTarget(newEp);
      } else {
        // clicked somewhere invalid, clear selection
        setSelected(null);
        setLegalMoves([]);
      }
    } else {
      // selecting a piece for the first time
      if (piece && ((turn === 'white' && isWhite(piece)) || (turn === 'black' && isBlack(piece)))) {
        setSelected([r, c]);
        setLegalMoves(getFullLegalMoves(board, r, c, piece, castlingRights, enPassantTarget));
      }
    }
  };

  const formatTime = (s) => {
    const min = Math.floor(s / 60);
    const sec = s % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  return (
    <div>
      <h1 className="title">Chess Game React Project</h1>
      <p style={{textAlign: 'center'}}>I built this game to learn React state management. It took a while to get checkmate working!</p>
      
      <div className="main-container">
        <div>
          <h2>Black Time Left: {formatTime(blackTimer)}</h2>
          <div className="captured">White captured: {whiteCaptured.map(p => pieceSymbols[p]).join(' ')}</div>
          
          {gameOver && <h3 className="gameover">{gameOver}</h3>}
          
          <div className="board">
            {board.map((row, r) => (
              <div key={r} className="row">
                {row.map((piece, c) => {
                  const isLight = (r + c) % 2 === 0;
                  // check if square is selected or is a legal move to highlight it
                  const isSelected = selected && selected[0] === r && selected[1] === c;
                  const isLegal = legalMoves.some(m => m[0] === r && m[1] === c);
                  
                  let squareClass = isLight ? 'square light' : 'square dark';
                  if (isSelected) squareClass += ' selected';
                  if (isLegal) squareClass += ' legal';
                  
                  return (
                    <div 
                      key={c} 
                      className={squareClass}
                      onClick={() => handleSquareClick(r, c)}
                    >
                      <span className={isWhite(piece) ? 'white-p' : 'black-p'}>
                        {pieceSymbols[piece] || ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <h2>White Time Left: {formatTime(whiteTimer)}</h2>
          <div className="captured">Black captured: {blackCaptured.map(p => pieceSymbols[p]).join(' ')}</div>
          
          <br/>
          <button onClick={handleUndo} disabled={history.length === 0 || gameOver !== ''}>
            Undo My Mistake!
          </button>
        </div>
        
        <div className="sidebar">
          <h3>Move List</h3>
          <ul>
            {moves.map((m, i) => (
              <li key={i}>{i%2===0 ? Math.floor(i/2)+1 + '. ' : ''}{m}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default App;
