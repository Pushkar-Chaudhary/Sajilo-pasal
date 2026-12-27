// Three layers of hills. Far ranges drift more slowly than near ones while the page scrolls.
export function Ridges() {
  return <svg className="ridges" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path className="ridge ridge-far" d="M0 210 70 176l58 22 96-86 52 40 44-24 104-92 60 64 38-20 74 74 84-52 62 34 92-96 48 36 70-62 96 92 54-30 84 70 88-66 60 40 86-48 82 62v360H0Z" />
    <path className="ridge ridge-mid" d="M0 236c90-44 150-10 226-38s120-66 206-26 132 44 214 12 138-52 236-8 150 30 236-6 170-30 322 22v360H0Z" />
    <path className="ridge ridge-near" d="M0 286c150-40 262-26 392-8s250 14 392-12 260-22 380 2 190 10 276-10v360H0Z" />
  </svg>;
}
