"use client";

const SKIN = ["#F7D7BE", "#EEC39F", "#D9A27C", "#B9805C"];
const HAIR = ["#2B1D1A", "#4A2E22", "#1C1A24", "#6B3E26"];
const SHIRT = ["#FFFFFF", "#FBE7D6", "#E7F1FB", "#F7E6F0"];

/** Penjaga toko bergaya chibi: cewek (rambut cepol) atau cowok (rambut pendek), melambai ke kamera. */
export function Shopkeeper({ seed, apron, position, girl }: { seed: number; apron: string; position: [number, number, number]; girl: boolean }) {
  const skin = SKIN[seed % SKIN.length];
  const hair = HAIR[(seed >> 2) % HAIR.length];
  const shirt = SHIRT[(seed >> 4) % SHIRT.length];
  const pants = girl ? apron : "#3A4256";
  const m = (c: string, r = 0.8) => <meshStandardMaterial color={c} roughness={r} />;
  return (
    <group position={position}>
      {/* kaki & sepatu */}
      {[-1, 1].map((s) => (
        <group key={`l${s}`} position={[s * 0.075, 0, 0]}>
          <mesh position={[0, 0.2, 0]}>
            <capsuleGeometry args={[0.055, 0.26, 4, 10]} />
            {m(girl ? skin : pants)}
          </mesh>
          <mesh position={[0, 0.04, 0.03]} scale={[1, 0.6, 1.4]}>
            <sphereGeometry args={[0.07, 12, 8]} />
            {m(girl ? "#F2A93B" : "#FFFFFF", 0.5)}
          </mesh>
        </group>
      ))}
      {/* rok / celana */}
      {girl ? (
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.15, 0.24, 0.26, 18]} />
          {m(pants, 0.9)}
        </mesh>
      ) : (
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.2, 16]} />
          {m(pants, 0.9)}
        </mesh>
      )}
      {/* badan + celemek */}
      <mesh position={[0, 0.66, 0]}>
        <capsuleGeometry args={[0.15, 0.22, 4, 14]} />
        {m(shirt, 0.9)}
      </mesh>
      <mesh position={[0, 0.6, 0.11]} scale={[1, 1, 0.35]}>
        <boxGeometry args={[0.24, 0.32, 0.12]} />
        {m(apron, 0.85)}
      </mesh>
      <mesh position={[0, 0.56, 0.135]}>
        <boxGeometry args={[0.1, 0.06, 0.01]} />
        {m("#FFFFFF", 0.9)}
      </mesh>
      {/* lengan: kiri melambai */}
      <group position={[-0.17, 0.82, 0]} rotation={[0, 0, -2.5]}>
        <mesh position={[0, -0.14, 0]}>
          <capsuleGeometry args={[0.045, 0.2, 4, 8]} />
          {m(shirt, 0.9)}
        </mesh>
        <mesh position={[0, -0.28, 0]}>
          <sphereGeometry args={[0.05, 10, 8]} />
          {m(skin)}
        </mesh>
      </group>
      <group position={[0.17, 0.82, 0]} rotation={[0.25, 0, 0.18]}>
        <mesh position={[0, -0.14, 0]}>
          <capsuleGeometry args={[0.045, 0.2, 4, 8]} />
          {m(shirt, 0.9)}
        </mesh>
        <mesh position={[0, -0.28, 0]}>
          <sphereGeometry args={[0.05, 10, 8]} />
          {m(skin)}
        </mesh>
      </group>
      {/* kepala besar */}
      <group position={[0, 1.1, 0]}>
        <mesh scale={[1, 0.95, 0.95]}>
          <sphereGeometry args={[0.24, 24, 18]} />
          {m(skin, 0.7)}
        </mesh>
        {/* rambut */}
        <mesh position={[0, 0.05, -0.03]} scale={[1.08, 1, 1.06]}>
          <sphereGeometry args={[0.24, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          {m(hair, 0.55)}
        </mesh>
        <mesh position={[0, 0.02, -0.05]} scale={[1.07, 1.05, 1]}>
          <sphereGeometry args={[0.24, 20, 14, Math.PI * 0.5, Math.PI, 0, Math.PI * 0.85]} />
          {m(hair, 0.55)}
        </mesh>
        {/* poni */}
        {[-0.1, 0, 0.1].map((x, i) => (
          <mesh key={x} position={[x, 0.15, 0.17]} rotation={[0.9, 0, (i - 1) * -0.35]} scale={[1, 1, 0.5]}>
            <coneGeometry args={[0.07, 0.16, 8]} />
            {m(hair, 0.55)}
          </mesh>
        ))}
        {girl ? (
          <>
            {/* dua cepol + pita */}
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position={[s * 0.2, 0.2, -0.04]}>
                  <sphereGeometry args={[0.095, 14, 10]} />
                  {m(hair, 0.55)}
                </mesh>
                <mesh position={[s * 0.15, 0.16, 0.06]} rotation={[0, 0, s * 0.6]}>
                  <torusGeometry args={[0.035, 0.016, 6, 12]} />
                  {m(apron, 0.7)}
                </mesh>
              </group>
            ))}
          </>
        ) : (
          <mesh position={[0.06, 0.24, 0.02]} rotation={[0.4, 0, -0.5]}>
            <coneGeometry args={[0.05, 0.12, 8]} />
            {m(hair, 0.55)}
          </mesh>
        )}
        {/* wajah */}
        {[-1, 1].map((s) => (
          <group key={`e${s}`} position={[s * 0.085, -0.01, 0.205]}>
            <mesh scale={[0.85, 1.15, 0.5]}>
              <sphereGeometry args={[0.035, 14, 10]} />
              <meshStandardMaterial color="#2A1C22" roughness={0.2} />
            </mesh>
            <mesh position={[0.011, 0.016, 0.016]}>
              <sphereGeometry args={[0.011, 8, 6]} />
              <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
            </mesh>
            <mesh position={[s * 0.045, -0.055, -0.01]} scale={[1, 0.55, 0.3]}>
              <sphereGeometry args={[0.032, 10, 8]} />
              <meshStandardMaterial color="#F59AB0" transparent opacity={0.8} roughness={1} />
            </mesh>
            {girl && (
              <mesh position={[s * 0.018, 0.03, 0.005]} rotation={[0, 0, s * -0.5]}>
                <boxGeometry args={[0.03, 0.006, 0.006]} />
                <meshStandardMaterial color="#2A1C22" />
              </mesh>
            )}
          </group>
        ))}
        <mesh position={[0, -0.09, 0.214]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.035, 0.009, 6, 14, Math.PI]} />
          <meshStandardMaterial color="#B5405E" />
        </mesh>
      </group>
    </group>
  );
}

