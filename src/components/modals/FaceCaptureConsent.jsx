export default function FaceCaptureConsent({ onAgree, additionalText }) {
  return (
    <section className="p-5 text-sm leading-6">
      <h3 className="mb-2 font-serif text-xl">Before you add an image</h3>
      <p>Beige processes your photo or video to provide cosmetic guidance. The upload is discarded after processing. If you choose to save a result, your account stores the assessment and recommendations.</p>
      {additionalText && <p className="mt-2">{additionalText}</p>}
      <button type="button" onClick={onAgree} className="mt-4 bg-[#72543D] px-4 py-2 text-white">
        I consent to face analysis
      </button>
    </section>
  );
}
