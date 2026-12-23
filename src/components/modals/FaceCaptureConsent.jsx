export default function FaceCaptureConsent({ onAgree, additionalText, claudeAdvisorEnabled }) {
  return (
    <section className="p-5 text-sm leading-6">
      <h3 className="mb-2 font-serif text-xl">Before you add an image</h3>
      <p>Beige processes your photo or video to provide cosmetic guidance. By default, the upload is discarded after processing. You can save the assessment to your account and separately choose to keep a photo for quality review when available.</p>
      {claudeAdvisorEnabled && <p className="mt-2">Beige shares detected concern scores and confidence levels with Claude to help choose follow-up questions and explain the assessment.</p>}
      {additionalText && <p className="mt-2">{additionalText}</p>}
      <button type="button" onClick={onAgree} className="mt-4 rounded-full bg-[#72543D] px-4 py-2 text-white">
        I consent to face analysis
      </button>
    </section>
  );
}
