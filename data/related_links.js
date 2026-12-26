"use strict";

// Reading list for the Related ideas tab. Every address was opened and its
// title checked. "start" is written for a general reader, "deeper" for someone
// who wants the source. Each entry: [title, address, what it is].
window.OPH_RELATED_LINKS = {
  "causal-sets": {
    start: [
      ["The cosmic family tree", "https://plus.maths.org/cosmic-family-tree", "Plus Magazine"],
      ["Fay Dowker: Spacetime Atoms and the Unity of Physics", "https://www.youtube.com/watch?v=VhHE86d-Th8", "public lecture, 72 min"]],
    deeper: [["Sumati Surya, The causal set approach to quantum gravity", "https://arxiv.org/abs/1903.11544", "review"]]},
  "bit-strings": {
    start: [
      ["H. Pierre Noyes", "https://en.wikipedia.org/wiki/H._Pierre_Noyes", "Wikipedia"],
      ["Ted Bastin", "https://en.wikipedia.org/wiki/Ted_Bastin", "Wikipedia"]],
    deeper: [["H. Pierre Noyes, A Short Introduction to Bit-String Physics", "https://arxiv.org/abs/hep-th/9707020", "memoir and summary"]]},
  "quantum-memory": {
    start: [["Open quantum system", "https://en.wikipedia.org/wiki/Open_quantum_system", "Wikipedia, on memory and its absence"]],
    deeper: [
      ["Milz and Modi, Quantum stochastic processes and quantum non-Markovian phenomena", "https://arxiv.org/abs/2012.01894", "tutorial for students"],
      ["Chiribella, D’Ariano and Perinotti, Quantum Circuits Architecture", "https://arxiv.org/abs/0712.1325", "the quantum comb"]]},
  automata: {
    start: [
      ["Inventing Game of Life (John Conway)", "https://www.youtube.com/watch?v=R9Plq-D1gEk", "Numberphile, 11 min"],
      ["Play the Game of Life", "https://playgameoflife.com/", "in your browser"],
      ["Conway’s Game of Life", "https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life", "Wikipedia"]],
    deeper: [["Martin Gardner, Mathematical Games, October 1970", "https://doi.org/10.1038/scientificamerican1070-120", "the column that introduced Life"]]},
  wolfram: {
    start: [
      ["Stephen Wolfram’s announcement of the project", "https://writings.stephenwolfram.com/2020/04/finally-we-may-have-a-path-to-the-fundamental-theory-of-physics-and-its-beautiful/", "long, with many pictures"],
      ["The Wolfram Physics Project", "https://www.wolframphysics.org/", "project site"]],
    deeper: [["Jonathan Gorard, Some Relativistic and Gravitational Properties of the Wolfram Model", "https://arxiv.org/abs/2004.14810", "paper"]]},
  sandpiles: {
    start: [
      ["Sandpiles", "https://www.youtube.com/watch?v=1MtEUErz7Gg", "Numberphile, 24 min"],
      ["The Amazing, Autotuning Sandpile", "https://nautil.us/the-amazing-autotuning-sandpile-235361", "Nautilus"],
      ["Wilson’s algorithm: a fair random maze from popped loops", "https://en.wikipedia.org/wiki/Maze_generation_algorithm#Wilson's_algorithm", "Wikipedia"]],
    deeper: [["Bond and Levine, Abelian networks I", "https://arxiv.org/abs/1309.3445", "paper"]]},
  settling: {
    start: [
      ["The 2024 Nobel Prize in Physics", "https://www.nobelprize.org/prizes/physics/2024/popular-information/", "popular information"],
      ["The Strange Physics That Gave Birth to AI", "https://www.quantamagazine.org/the-strange-physics-that-gave-birth-to-ai-20250430/", "Quanta Magazine"],
      ["The Genius Neuroscientist Who Might Hold the Key to True AI", "https://www.wired.com/story/karl-friston-free-energy-principle-artificial-intelligence/", "WIRED, on Karl Friston"],
      ["To Make Sense of the Present, Brains May Predict the Future", "https://www.quantamagazine.org/to-make-sense-of-the-present-brains-may-predict-the-future-20180710/", "Quanta Magazine"]],
    deeper: [
      ["John Hopfield, Neural networks and physical systems with emergent collective computational abilities", "https://pmc.ncbi.nlm.nih.gov/articles/PMC346238/", "1982 paper"],
      ["Karl Friston, The free-energy principle: a unified brain theory?", "https://doi.org/10.1038/nrn2787", "2010 paper"],
      ["OPH and the free energy principle, side by side", "https://github.com/docxology/OPH-FEP-Synergetics", "an independent project"]]},
  holography: {
    start: [
      ["The Two Faces of Space-Time", "https://www.quantamagazine.org/the-two-faces-of-space-time-20240925/", "Quanta Magazine"],
      ["The Holographic Universe Explained", "https://www.youtube.com/watch?v=klpDHn8viX8", "PBS Space Time, 18 min"],
      ["How Space and Time Could Be a Quantum Error-Correcting Code", "https://www.quantamagazine.org/how-space-and-time-could-be-a-quantum-error-correcting-code-20190103/", "Quanta Magazine"]],
    deeper: [["Leonard Susskind, The World as a Hologram", "https://arxiv.org/abs/hep-th/9409089", "1994 paper"]]},
  "heat-gravity": {
    start: [
      ["Is Gravity Just Entropy Rising?", "https://www.quantamagazine.org/is-gravity-just-entropy-rising-long-shot-idea-gets-another-look-20250613/", "Quanta Magazine"],
      ["Entropic gravity", "https://en.wikipedia.org/wiki/Entropic_gravity", "Wikipedia"]],
    deeper: [["Ted Jacobson, Thermodynamics of Spacetime: The Einstein Equation of State", "https://arxiv.org/abs/gr-qc/9504004", "1995 paper"]]},
  "fermion-systems": {
    start: [
      ["A general introduction by the researchers", "https://causal-fermion-system.com/intro-general/", "demanding"],
      ["Causal fermion systems", "https://en.wikipedia.org/wiki/Causal_fermion_systems", "Wikipedia"]],
    deeper: [["Finster and Kleiner, Causal Fermion Systems as a Candidate for a Unified Physical Theory", "https://arxiv.org/abs/1502.03587", "paper"]]},
  lattice: {
    start: [
      ["Supercomputers aid scientists studying the smallest particles in the universe", "https://www.ornl.gov/news/supercomputers-aid-scientists-studying-smallest-particles-universe/", "Oak Ridge National Laboratory"],
      ["Lattice QCD", "https://en.wikipedia.org/wiki/Lattice_QCD", "Wikipedia"]],
    deeper: [["Dürr, Fodor and colleagues, Ab-initio Determination of Light Hadron Masses", "https://arxiv.org/abs/0906.3599", "the proton mass, computed"]]},
  complexity: {
    start: [
      ["A Short Guide to Hard Problems", "https://www.quantamagazine.org/a-short-guide-to-hard-problems-20180716/", "Quanta Magazine"],
      ["P vs NP Explained", "https://www.youtube.com/watch?v=pQsdygaYcE4", "Quanta Magazine, 20 min"],
      ["P versus NP problem", "https://simple.wikipedia.org/wiki/P_versus_NP_problem", "Simple English Wikipedia"],
      ["Computational irreducibility", "https://en.wikipedia.org/wiki/Computational_irreducibility", "Wikipedia"]],
    deeper: [
      ["Stephen Wolfram, A New Kind of Science, page 737", "https://www.wolframscience.com/nks/p737--computational-irreducibility/", "book section with pictures"],
      ["Stephen Wolfram, Undecidability and intractability in theoretical physics", "https://doi.org/10.1103/PhysRevLett.54.735", "1985 paper"]]},
  "it-from-bit": {
    start: [
      ["It from bit?", "https://plus.maths.org/it-bit", "Plus Magazine"],
      ["Digital physics", "https://en.wikipedia.org/wiki/Digital_physics", "Wikipedia"]],
    deeper: [["Gerard ’t Hooft, The Cellular Automaton Interpretation of Quantum Mechanics", "https://arxiv.org/abs/1405.1548", "a book of 259 pages"]]}
};
