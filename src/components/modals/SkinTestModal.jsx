import SkinZoneFindings from "./SkinZoneFindings";
import ScanSaveConsent from "./ScanSaveConsent";
import { useEffect, useState } from "react";
// import { api_base_url } from "../../utils/env"
import { env } from "../../utils/env";
import {
  X,
  GripHorizontal,
  Check,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";
import { skinAnalyze } from "../../redux/slices/aiSlice.jsx";
import { aiAnalyze } from "../../api/Aianalyze";
import SkinCapture, { defaultSkinCapture } from "./SkinCapture";
import AIQuestionnaire, { applicableQuestions, missingRequired } from "./AIQuestionnaire";
import SkinRoutine from "./SkinRoutine";
import FaceCaptureConsent from "./FaceCaptureConsent";
import { selectIsLogin } from "../../redux/slices/authSlices.jsx";
import { useAppContext } from "../../context/AppContext.jsx";


const allergyQuestion = "Any known ingredient allergies?";

const skinQuestions = [
  { question: "Are you pregnant or breastfeeding?", options: ["No", "Yes", "Prefer not to say"] },
  {
    question: "After cleansing, how does your skin usually feel?",
    options: [
      "Comfortable",
      "Tight or dry",
      "Oily",
      "Dry in some areas, oily in others",
    ],
  },
  {
    question: "Where do you notice shine during the day?",
    options: [
      "Little or none",
      "Mostly forehead, nose and chin",
      "Across most of my face",
    ],
  },
  {
    question: "How often do products cause stinging or irritation?",
    options: ["Rarely", "Sometimes", "Often"],
  },
  { question: allergyQuestion },
];

const hairQuestions = [
  {
    question: "What is your natural hair pattern, without styling?",
    options: ["Straight", "Wavy", "Curly", "Coily", "Not sure"],
  },
  {
    question: "How does your scalp usually feel between washes?",
    options: ["Balanced", "Oily", "Dry", "Not sure"],
  },
  {
    question: "How do your lengths and ends usually feel?",
    options: ["Soft and comfortable", "Dry or frizzy", "Oily", "Not sure"],
  },
  {
    question: "Is your hair coloured or chemically treated?",
    options: ["Yes", "No"],
  },
];


export default function SkinTestModal() {
  const { close: onClose, onSkinRecommendation: onAdd, open, products, aiAvailability } = useAppContext();
  const [consent, setConsent] = useState(false);
  const [advisorConsent, setAdvisorConsent] = useState(false);
  const [saveResult, setSaveResult] = useState(false);
  const [savePhoto, setSavePhoto] = useState(false);
  const [savedScanId, setSavedScanId] = useState(null);
  const [routineKey, setRoutineKey] = useState("");
  const isLogin = useSelector(selectIsLogin);
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState({});
  const [questionnaireAnswers, setQuestionnaireAnswers] = useState({});
  const [followUp, setFollowUp] = useState(null);
  const [followUpAnswers, setFollowUpAnswers] = useState({});
  const bank = aiAvailability?.questionnaire;
  const questions = applicableQuestions(bank, questionnaireAnswers);
  const setQuestionAnswer = (key, value) => setQuestionnaireAnswers((previous) => ({ ...previous, [key]: value }));
  const [captures, setCaptures] = useState({});
  const captureSettings = aiAvailability?.capture || defaultSkinCapture;
  const neededAngles = captureSettings.angles === "three" ? ["front", "left", "right"] : ["front"];
  const [showProfile, setShowProfile] = useState(false);
  const [addedProducts, setAddedProducts] = useState([]);
  const [addingProducts, setAddingProducts] = useState(false);
  const [AnalysisResult, setAnalysisResult] = useState(null);
  const [loading, setloading] = useState(false)
  const dispatch = useDispatch();



  const getQuestionAnswerArray = () => {
    const skinAnswers = skinQuestions.map((item, index) => ({
      category: "Skin",
      question: item.question,
      answer: answers[`1-${index}`]?.trim() || "",
    }));

    const hairAnswers = hairQuestions.map((item, index) => ({
      category: "Hair",
      question: item.question,
      answer: answers[`2-${index}`] || "",
    }));

    return bank ? hairAnswers : [...skinAnswers, ...hairAnswers];
  };

  const handleAnswer = (questionIndex, answer) => {
    setAnswers((prev) => ({
      ...prev,
      [`${step}-${questionIndex}`]: answer,
    }));
  };

  const handleBack = () => {
    if (step === 4) {
      setFollowUp(null);
      setFollowUpAnswers({});
    }
    if (step > 1) {
      setStep((prev) => prev - 1);
    }
  };



  // LOG-20: count each step reached, for the drop-off report.
  useEffect(() => { aiAnalyze.event("skin", "started"); }, []);

  function showResult(result) {
    if (!result?.success || !result?.data) throw new Error(result?.message || "Skin analysis failed.");
    aiAnalyze.event("skin", "results");
    setAnalysisResult(result.data);
    setRoutineKey("");
    setAddedProducts([]);
    setSavedScanId(result.savedAnalysisId || null);
    setFollowUp(null);
    setFollowUpAnswers({});
    if (result.savedAnalysisId === null) toast.error("Your result could not be saved to your account.");
    setCaptures({});
    setShowProfile(true);
  }

  const handleContinue = async () => {
    if (step === 1) {
      const unanswered = bank ? missingRequired(questions, questionnaireAnswers)
        : skinQuestions.some((_, index) => !answers[`1-${index}`]?.trim());

      if (unanswered) {
        toast.error("Answer the required skin questions before continuing.");
        return;
      }

      aiAnalyze.event("skin", "questions");
      setStep(2);
      return;
    }

    if (step === 2) {
      const unanswered = hairQuestions.some(
        (_, index) => !answers[`2-${index}`]
      );

      if (unanswered) {
        toast.error("Please answer all hair questions before continuing.");
        return;
      }

      setStep(3);
      return;
    }

    if (step === 4 && followUp) {
      if (loading) return;
      if (missingRequired(followUp.questions, followUpAnswers)) {
        toast.error("Answer the required follow-up questions before continuing.");
        return;
      }
      setloading(true);
      try {
        showResult(await aiAnalyze.skinFollowUp({ token: followUp.token, answers: followUpAnswers }));
      } catch (error) {
        toast.error(error?.message || "Unable to complete your assessment.");
      } finally {
        setloading(false);
      }
      return;
    }

    if (loading || !consent) return;
    if (bank && missingRequired(questions, questionnaireAnswers)) {
      setStep(1);
      toast.error("Review the required skin questions before continuing.");
      return;
    }

    if (!neededAngles.every((angle) => captures[angle])) {
      toast.error("Complete the required captures before continuing.");
      return;
    }

    setloading(true);

    try {
      const questionAnswerArray = getQuestionAnswerArray();

      const formData = new FormData();

      formData.append("image", captures.front.files[0]);
      if (captures.front.colour) formData.append("cheekColour", captures.front.colour.join(","));
      const selectedCaptures = neededAngles.map((angle) => captures[angle]);
      if (neededAngles.length === 3) {
        formData.append("left", captures.left.files[0]);
        formData.append("right", captures.right.files[0]);
      } else {
        captures.front.files.slice(1).forEach((file, index) => formData.append("frame" + (index + 2), file));
      }
      formData.append("captureSource", selectedCaptures.some(({ source }) => source === "upload") ? "upload" : "camera");
      formData.append("captureQuality", String(Math.min(...selectedCaptures.map(({ score }) => score))));
      formData.append("consent", "true");
      formData.append("advisorConsent", String(advisorConsent));
      formData.append("saveResult", String(isLogin && saveResult));
      formData.append("savePhoto", String(Boolean(isLogin && saveResult && savePhoto && aiAvailability?.photoRetentionDays)));
      formData.append("answers", JSON.stringify(questionAnswerArray));
      if (bank) {
        formData.append("questionnaire", JSON.stringify(questionnaireAnswers));
        formData.append("questionRevision", String(bank.revision));
      }

      aiAnalyze.event("skin", "capture");
      const result = await dispatch(skinAnalyze(formData)).unwrap();
      if (result?.success && result.followUp) {
        setCaptures({});
        setFollowUp(result.followUp);
        setFollowUpAnswers({});
        setStep(4);
        return;
      }
      showResult(result);
    } catch (error) {
      console.error("Skin analysis error:", error);

      toast.error(
        error?.message || "Unable to analyze your media. Please try again."
      );

    } finally {
      setloading(false);
    }
  };



  const handleEditAnswers = () => {
    setShowProfile(false);
    setStep(1);
  };

  const getSkinType = () => {
    return AnalysisResult?.skinAnalysis?.skinType || "Not assessed";
  };

  const hairType =
    AnalysisResult?.hairAnalysis?.hairType ||
    answers["2-0"] ||
    "Not assessed";
  const scalpType =
    AnalysisResult?.hairAnalysis?.scalpCondition ||
    answers["2-1"] ||
    "Not assessed";
  const hairCondition =
    AnalysisResult?.hairAnalysis?.hairCondition || "Not assessed";
  const skinTone =
    AnalysisResult?.skinAnalysis?.tone?.monk
      ? `Estimated Monk ${AnalysisResult.skinAnalysis.tone.monk}`
      : AnalysisResult?.skinAnalysis?.skinToneObservation || "Not assessed";
  const skinSummary = AnalysisResult?.skinAnalysis?.summary || "";
  const hairSummary = AnalysisResult?.hairAnalysis?.summary || "";
  const visibleConcerns =
    AnalysisResult?.skinAnalysis?.visibleConcerns || [];
  const generalAdvice =
    AnalysisResult?.recommendations?.generalAdvice || [];
  const morningRoutine =
    AnalysisResult?.recommendations?.morningRoutine || [];
  const nightRoutine =
    AnalysisResult?.recommendations?.nightRoutine || [];
  const hairCareRoutine =
    AnalysisResult?.recommendations?.hairCareRoutine || [];
  const routineOptions = AnalysisResult?.routines || [];
  const routine = routineOptions.find(({ key }) => key === routineKey) || routineOptions[0];
  const availableProducts = AnalysisResult?.recommendedProducts || [];
  const routineProductIds = new Set(routine
    ? [...routine.steps.AM, ...routine.steps.PM].flatMap((entry) => entry.productIds)
    : []);
  const dynamicProducts = routine
    ? availableProducts.filter(({ _id }) => routineProductIds.has(String(_id)))
    : availableProducts;
  const disclaimer = AnalysisResult?.disclaimer || "";
  const safety = AnalysisResult?.safety || {};
  const skinTexts = aiAvailability?.skinTexts;
  const lowConfidence = Array.isArray(visibleConcerns) &&
    visibleConcerns.some((item) => typeof item?.confidence === "string" && item.confidence.toLowerCase() === "low");

  const needsSelection = (recommendation) => {
    const product = products.find(({ id }) => id === String(recommendation?._id));
    return (product?.variants || []).filter(({ stock }) => stock > 0).length > 1;
  };

  const handleAddToBag = async (recommendations) => {
    if (addingProducts) return;
    if (!isLogin) {
      toast.error("Sign in to add recommendations to your bag.");
      return;
    }
    setAddingProducts(true);
    const added = new Set(addedProducts);
    const addedBefore = added.size;
    const choicesNeeded = recommendations.some(needsSelection);
    try {
      for (const product of recommendations) {
        const key = String(product?._id || "");
        if (key && !added.has(key) && !needsSelection(product) && await onAdd(product, savedScanId)) added.add(key);
      }
      setAddedProducts([...added]);
      const count = added.size - addedBefore;
      if (choicesNeeded) toast.info("Choose an option for the remaining products.");
      if (count) toast.success(count === 1 ? "Added to your bag." : `Added ${count} products to your bag.`);
    } finally {
      setAddingProducts(false);
    }
  };

  return (
    <div className="flex max-h-[90vh] flex-col overflow-hidden bg-[#FCFAF6] text-[#3F352D]">
      {/* HEADER (unchanged) */}
      <header className="sticky top-0 z-20 shrink-0 bg-[#FCFAF6] px-6 pt-5 max-[768px]:px-3 max-[768px]:pt-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl tracking-tight max-[550px]:text-[20px] max-[450px]:text-[18px]">
            Find your care ritual
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 transition hover:bg-[#F2EAE0]"
            aria-label="Close skin test"
          >
            <X size={21} strokeWidth={1.5} />
          </button>
        </div>

        <div
          data-drag-handle
          className="flex cursor-grab  max-[550px]:hidden touch-none justify-end pr-2 text-[#A58B70] active:cursor-grabbing"
        >
          <GripHorizontal size={23} strokeWidth={1.3} />
        </div>

        {!showProfile && (
          <div className="flex items-center justify-between border-t border-[#E2D4C3] py-5">
            {["Skin test", "Hair test", "Your photo"].map((label, index) => {
              const number = index + 1;
              const active = step === number;
              const completed = step > number;

              return (
                <div
                  key={label}
                  className={`flex items-center gap-2 text-xs max-[768px]:text-[10px] max-[768px]:gap-1 ${active || completed
                    ? "font-medium text-[#72543D]"
                    : "text-[#A58B70]"
                    }`}
                >
                  <span
                    className={`flex h-6 w-6 max-[768px]:h-5 max-[768px]:w-5 items-center justify-center rounded-full border ${active || completed
                      ? "border-[#72543D] bg-[#72543D] text-white"
                      : "border-[#D6C2A8]"
                      }`}
                  >
                    {completed ? <Check size={13} /> : number}
                  </span>

                  <span>{label}</span>
                </div>
              );
            })}
          </div>
        )}
      </header>

      {/* CARE PROFILE — CHANGED: now renders dynamic data from AnalysisResult */}
      {showProfile ? (
        <>
          <main className="min-h-0 flex-1 overflow-y-auto px-6 pb-8 max-[768px]:px-3 max-[768px]:pb-6">
            <p className="mb-3 mt-7 max-[991px]:mt-4 max-[768px]:mt-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#72543D]">
              Your care profile
            </p>

            <h2 className="mb-6 font-serif text-[30px] max-[991px]:text-[26px] max-[768px]:text-[22px] max-[550px]:text-[20px] max-[450px]:text-[18px]">
              A ritual for you
            </h2>

            {/* PROFILE CARDS */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="border border-[#E2D4C3] bg-[#F5EEE2] p-4 max-[881px]:p-3">
                <p className="text-xs text-[#806D5B]">
                  Skin type
                </p>

                <h3 className="mt-3 text-[20px] max-[768px]:text-[18px] max-[550px]:text-[16px]  font-semibold leading-6">
                  {getSkinType()}
                </h3>
                {AnalysisResult?.skinAnalysis?.skinTypeDescription && (
                  <p className="mt-2 text-sm">{AnalysisResult.skinAnalysis.skinTypeDescription}</p>
                )}
              </div>

              <div className="border border-[#E2D4C3] bg-[#F5EEE2] p-4 max-[881px]:p-3">
                <p className="text-xs text-[#806D5B]">
                  Hair type · AI analysis
                </p>

                <h3 className="mt-3 text-[20px] max-[768px]:text-[18px] max-[550px]:text-[16px] font-semibold leading-6">
                  {hairType}
                </h3>

                <p className="mt-3 text-xs text-[#806D5B]">
                  Scalp: {scalpType}
                </p>
              </div>

              <div className="border border-[#E2D4C3] bg-[#F5EEE2] p-4 max-[881px]:p-3">
                <p className="text-xs text-[#806D5B]">
                  Skin tone · AI analysis
                </p>

                <h3 className="mt-3 text-[20px] max-[768px]:text-[18px] max-[550px]:text-[16px]  font-semibold leading-6">
                  {skinTone}
                </h3>
              </div>
            </div>

            {/* SUMMARIES */}
            {skinSummary && (
              <p className="text-sm leading-6 text-[#806D5B] mt-3">
                {skinSummary}
              </p>
            )}
            {hairSummary && (
              <p className="text-sm leading-6 text-[#806D5B] mt-2">
                {hairSummary}
              </p>
            )}

            {/* SAFETY RULE OUTPUT: dermatologist banner, warnings and why products were chosen */}
            {(safety.dermBanner || safety.warnings?.length > 0 || safety.messages?.length > 0) && (
              <div className="mt-4 space-y-2" role="status">
                {safety.dermBanner && (
                  <p className="border border-[#A58B70] bg-[#F0E6D6] p-3 text-sm text-[#3F352D]">
                    {safety.referralText || skinTexts?.referral || "Consider talking with a dermatologist about this concern."}
                  </p>
                )}
                {safety.warnings?.map((text) => (
                  <p key={text} className="border-l-2 border-[#A58B70] pl-2 text-sm text-[#3F352D]">{text}</p>
                ))}
                {safety.messages?.map((text) => (
                  <p key={text} className="text-xs text-[#806D5B]">{text}</p>
                ))}
              </div>
            )}

            {/* VISIBLE CONCERNS */}
            {visibleConcerns.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-medium mb-2">Visible concerns</h3>
                <ul className="space-y-2">
                  {visibleConcerns.map((concern) => (
                    <li key={concern.key} className="border border-[#E2D4C3] p-3 text-sm">
                      <p className="font-medium text-[#3F352D]">
                        {concern.icon && <span aria-hidden="true">{concern.icon} </span>}
                        {concern.concern}{concern.severity && ` · Estimated ${concern.severity.toLowerCase()}`}
                      </p>
                      <p className="text-xs capitalize text-[#806D5B]">
                        {concern.confidence === "self-reported" ? "Self-reported" : concern.confidence + " confidence"}
                      </p>
                      {concern.observation && <p className="mt-2">{concern.observation}</p>}
                      {concern.explanation && <div className="mt-2 space-y-1" dangerouslySetInnerHTML={{ __html: concern.explanation }} />}
                      {concern.severityText && <p className="mt-2">{concern.severityText}</p>}
                      {concern.referral && <p className="mt-2 border-l-2 border-[#A58B70] pl-2">
                        {skinTexts?.referral || "Consider talking with a dermatologist about this concern."}
                      </p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <SkinZoneFindings findings={AnalysisResult?.skinAnalysis?.zoneFindings} />

            {routine && <SkinRoutine options={routineOptions} routine={routine}
              products={availableProducts} onSelect={setRoutineKey} />}
            {((!routine && (morningRoutine.length > 0 || nightRoutine.length > 0)) ||
              hairCareRoutine.length > 0) && (
                <div className="mt-5 border border-[#E2D4C3] bg-[#F0E6D6] px-4 py-4 text-sm leading-6 text-[#806D5B]">
                  {!routine && morningRoutine.length > 0 && (
                    <div className="mb-2">
                      <p className="font-medium text-[#3F352D]">
                        Morning routine
                      </p>
                      <ul className="list-disc pl-5">
                        {morningRoutine.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {!routine && nightRoutine.length > 0 && (
                    <div className="mb-2">
                      <p className="font-medium text-[#3F352D]">Night routine</p>
                      <ul className="list-disc pl-5">
                        {nightRoutine.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {hairCareRoutine.length > 0 && (
                    <div>
                      <p className="font-medium text-[#3F352D]">
                        Hair care routine
                      </p>
                      <ul className="list-disc pl-5">
                        {hairCareRoutine.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

            {/* GENERAL ADVICE */}
            {generalAdvice.length > 0 && (
              <div className="mt-3 border-l border-[#A58B70] pl-3 text-xs leading-5 text-[#806D5B]">
                <ul className="list-disc pl-4">
                  {generalAdvice.map((advice, i) => (
                    <li key={i}>{advice}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* RECOMMENDED PRODUCTS (DYNAMIC) */}
            <h3 className="my-5 max-[768px]:my-2 text-base font-medium">
              Explore care for your routine
            </h3>

            {dynamicProducts.length === 0 && (
              <p className="text-sm text-[#806D5B]">
                {skinTexts?.noRecommendations || "No product recommendations available yet."}
              </p>
            )}

            {dynamicProducts.length > 1 && (
              <button type="button" onClick={() => handleAddToBag(dynamicProducts)}
                disabled={addingProducts || dynamicProducts.every((product) => addedProducts.includes(String(product._id)))}
                className="mb-3 border border-[#72543D] px-4 py-2 text-sm disabled:opacity-50">
                {addingProducts ? "Adding…" : "Add routine to bag"}
              </button>
            )}

            {dynamicProducts.map((product) => {
              const productKey = String(product._id || product.productname || "");
              const isAdded = addedProducts.includes(productKey);

              return (
                <div
                  key={product._id || product.productname}
                  className="border-b border-[#E2D4C3] py-5 max-[768px]:py-4 max-[550px]:py-3"
                >
                  <h4 className="text-sm font-semibold">
                    {product.productname}
                  </h4>

                  <div className="mt-3 flex items-start justify-between gap-4">
                    <p className="flex-1 text-xs leading-5 text-[#806D5B]">
                      {product.description}
                    </p>

                    <button
                      type="button"
                      onClick={() => needsSelection(product)
                        ? open("product", String(product._id), { scanId: savedScanId })
                        : handleAddToBag([product])}
                      disabled={isAdded || addingProducts}
                      className={`shrink-0 border px-4 py-3 text-xs transition ${isAdded
                        ? "border-black bg-black text-white"
                        : "border-[#A58B70] bg-transparent text-[#3F352D] hover:bg-[#F2EAE0]"
                        }`}
                    >
                      {isAdded ? "Added to bag" : needsSelection(product) ? "Choose options" : "Add to bag"}
                    </button>
                  </div>

                  <p className="mt-3 text-sm">
                    ₹{product.final_price || product.price}
                  </p>

                  {product.reason && (
                    <p className="mt-1 text-xs leading-5 text-[#806D5B] italic">
                      {product.reason}
                    </p>
                  )}

                  {product.ingredientMatches?.map(({ concern, ingredients }) => (
                    <p key={concern} className="mt-1 text-xs text-[#806D5B]">
                      {concern} ingredient match · {ingredients.join(", ")}
                    </p>
                  ))}

                  {product.safetyNotes?.map((note) => (
                    <p key={note} className="mt-1 text-xs font-medium text-[#3F352D]">{note}</p>
                  ))}

                  {product.usage && (
                    <p className="mt-1 text-xs leading-5 text-[#806D5B]">
                      Usage: {product.usage}
                    </p>
                  )}
                </div>
              );
            })}

            {lowConfidence && (AnalysisResult?.lowConfidenceText || skinTexts?.lowConfidence) && (
              <p className="mt-3 text-sm text-[#806D5B]">{AnalysisResult?.lowConfidenceText || skinTexts.lowConfidence}</p>
            )}
            {aiAvailability?.rescanDays && (
              <p className="mt-3 text-sm text-[#806D5B]">
                Re-scan in about {aiAvailability.rescanDays} days to track your progress
                {savedScanId ? "; your result is saved to your account." : "."}
              </p>
            )}
            {AnalysisResult?.noRecommendationsText && (
              <p className="mt-3 text-sm text-[#806D5B]">{AnalysisResult.noRecommendationsText}</p>
            )}
            {disclaimer && (
              <p className="mt-3 text-xs leading-5 text-[#806D5B]">
                {disclaimer}
              </p>
            )}

            {hairCondition && hairCondition !== "Not assessed" && (
              <div className="mt-2 border-l border-[#A58B70] pl-3 text-xs leading-5 text-[#806D5B]">
                Hair condition: {hairCondition}
              </div>
            )}

            <div className="mt-2 border-l border-[#A58B70] pl-3 text-xs leading-5 text-[#806D5B]">
              These are cosmetic care suggestions, not a diagnosis. For
              persistent irritation or scalp symptoms, consult a qualified
              professional.
            </div>
          </main>

          {/* PROFILE FOOTER (unchanged) */}
          <footer className="flex shrink-0 items-center justify-between gap-4 bg-[#FCFAF6] px-6 py-5 sm:px-8">
            <button
              type="button"
              onClick={handleEditAnswers}
              className="text-sm underline underline-offset-4"
            >
              Edit answers
            </button>
          </footer>
        </>
      ) : (
        <>
          {/* QUESTIONNAIRE (unchanged) */}
          <main className="min-h-0 flex-1 overflow-y-auto px-6 pb-8 max-[768px]:px-3 max-[768px]:pb-6">
            {step === 1 && (
              <>
                <p className="mb-6 max-[768px]:mb-4 text-sm leading-6 text-[#806D5B]">
                  {skinTexts?.intro || "Tell us how your skin feels during an ordinary day."}
                </p>

                {bank ? <AIQuestionnaire questions={questions} values={questionnaireAnswers} setAnswer={setQuestionAnswer} />
                  : <div className="space-y-8">
                  {skinQuestions.map((item, index) => (
                    <section key={item.question}>
                      <h3 className="mb-5 text-[15px] font-medium leading-6">
                        {item.question}
                        <span className="ml-1 text-red-600">*</span>
                      </h3>

                      {item.options ? <div className="space-y-7">
                        {item.options.map((option) => (
                          <label
                            key={option}
                            className={`flex min-h-12 cursor-pointer items-center gap-3 border px-4 py-3 text-sm mb-3 transition ${answers[`1-${index}`] === option
                              ? "border-[#72543D] bg-[#F5EEE5]"
                              : "border-[#E2D4C3] hover:bg-[#F8F3EC]"
                              }`}
                          >
                            <input
                              type="radio"
                              name={`skin-question-${index}`}
                              checked={answers[`1-${index}`] === option}
                              onChange={() => handleAnswer(index, option)}
                              className="h-[18px] w-[18px] shrink-0 accent-[#72543D]"
                            />
                            <span>{option}</span>
                          </label>
                        ))}
                      </div> : (
                        <input type="text" aria-label={item.question} maxLength={500}
                          className="w-full border border-[#E2D4C3] p-3 text-sm"
                          placeholder="Ingredient names separated by commas, or None"
                          value={answers[`1-${index}`] || ""}
                          onChange={(event) => handleAnswer(index, event.target.value)} />
                      )}
                    </section>
                  ))}
                </div>}
              </>
            )}

            {step === 2 && (
              <>
                <p className="mb-8 text-sm leading-6 text-[#806D5B]">
                  Tell us about your natural hair and everyday routine.
                </p>

                <div className="space-y-8">
                  {hairQuestions.map((item, index) => (
                    <section key={item.question}>
                      <h3 className="mb-5 text-[15px] font-medium leading-6">
                        {item.question}
                        <span className="ml-1 text-red-600">*</span>
                      </h3>

                      <div className="space-y-7">
                        {item.options.map((option) => (
                          <label
                            key={option}
                            className={`flex min-h-12 cursor-pointer items-center gap-3 border px-4 py-3 text-sm  mb-3 transition ${answers[`2-${index}`] === option
                              ? "border-[#72543D] bg-[#F5EEE5]"
                              : "border-[#E2D4C3] hover:bg-[#F8F3EC]"
                              }`}
                          >
                            <input
                              type="radio"
                              name={`hair-question-${index}`}
                              checked={answers[`2-${index}`] === option}
                              onChange={() => handleAnswer(index, option)}
                              className="h-[18px] w-[18px] shrink-0 accent-[#72543D]"
                            />
                            <span>{option}</span>
                          </label>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </>
            )}

            {step === 4 && followUp && <>
              <h2 className="mb-4 text-lg font-medium">Follow-up questions</h2>
              <AIQuestionnaire questions={followUp.questions} values={followUpAnswers}
                setAnswer={(key, value) => setFollowUpAnswers((previous) => ({ ...previous, [key]: value }))} />
            </>}

            {step === 3 && !consent && <FaceCaptureConsent additionalText={skinTexts?.consent} claudeAdvisorEnabled={aiAvailability?.claudeAdvisorEnabled} onAgree={() => { aiAnalyze.event("skin", "consent"); setAdvisorConsent(Boolean(aiAvailability?.claudeAdvisorEnabled)); setConsent(true); }} />}

            {step === 3 && consent && (
              <>
                <SkinCapture settings={captureSettings} captures={captures} onChange={setCaptures} />

                {isLogin && <ScanSaveConsent saveResult={saveResult} setSaveResult={setSaveResult}
                  savePhoto={savePhoto} setSavePhoto={setSavePhoto} photoDays={aiAvailability?.photoRetentionDays} />}

              </>
            )}
          </main>

          {/* QUESTIONNAIRE FOOTER (unchanged) */}
          <footer className="sticky bottom-0 z-10 flex shrink-0 items-center justify-between bg-[#FCFAF6] px-6 py-5 max-[768px]:px-3 max-[768px]:pb-6">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                className="flex items-center gap-1 text-sm underline underline-offset-4 transition hover:text-[#72543D]"
              >
                <ArrowLeft size={15} />
                Back
              </button>
            ) : (
              <span />
            )}

            {/* <button
              type="button"
              onClick={handleContinue}
              className="bg-[#72543D] px-7 py-4 max-[768px]:px-3 max-[768px]:py-3 text-xs text-white transition hover:bg-[#5D4330]"
            >
              {step === 1
                ? "Continue to hair test"
                : step === 2
                  ? "Continue to photo"
                  : "View my care profile"}
            </button> */}



            <button
              type="button"
              onClick={handleContinue}
              disabled={loading || (step === 3 && !consent)}
              className={`bg-[#72543D] px-7 py-4 max-[768px]:px-3 max-[768px]:py-3 text-xs text-white transition hover:bg-[#5D4330] flex items-center justify-center gap-2 ${loading ? "cursor-not-allowed opacity-70" : ""
                }`}
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Analyzing your skin...
                </>
              ) : step === 1 ? (
                "Continue to hair test"
              ) : step === 2 ? (
                "Continue to photo"
              ) : (
                "View my care profile"
              )}
            </button>




          </footer>
        </>
      )}
    </div>
  );
}
