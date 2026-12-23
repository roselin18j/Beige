import VariantSwatch from "../VariantSwatch.jsx";
import ScanSaveConsent from "./ScanSaveConsent";
import LiveMakeupPreview from "./LiveMakeupPreview";
import { defaultSkinCapture, getUploadFrame } from "./SkinCapture";
import LookMatchedKit from "./LookMatchedKit";
import LookRecipes from "./LookRecipes";
import { aiAnalyze } from "../../api/Aianalyze";
import AIQuestionnaire, {
  applicableQuestions,
  missingRequired,
} from "./AIQuestionnaire";
import FaceCaptureConsent from "./FaceCaptureConsent";
import { selectIsLogin } from "../../redux/slices/authSlices.jsx";
import { useEffect, useRef, useState } from "react";
import { X, Camera, Upload, ImagePlus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { env } from "../../utils/env";
import { isVideoFile, validateMediaFile } from "../../utils/mediaUpload.js";
import { useAppContext } from "../../context/AppContext.jsx";
import { useDispatch, useSelector } from "react-redux";
import { makeupBaseAnalyze } from "../../redux/slices/aiSlice.jsx";

const lipColours = [
  { id: "none", name: "No lipstick", color: null },
  { id: "classic-red", name: "Classic red", color: "#B3202A" },
  { id: "soft-rose", name: "Soft rose", color: "#D98A98" },
  { id: "warm-nude", name: "Warm nude", color: "#B9806A" },
  { id: "deep-berry", name: "Deep berry", color: "#7A1F3D" },
];

const foundationShades = [
  { id: "none", name: "No foundation", color: null },
  { id: "ivory", name: "Ivory", color: "#EBD8BE" },
  { id: "sand", name: "Sand", color: "#DDBF9A" },
  { id: "honey", name: "Honey", color: "#C99A6B" },
  { id: "caramel", name: "Caramel", color: "#A87347" },
  { id: "espresso", name: "Espresso", color: "#6B4430" },
];

export default function TryOnModal({ onGenerate, aiAvailable = true }) {
  const { close: onClose, GetBagCount } = useAppContext();
  const inputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const cameraRequest = useRef(0);
  const imageRef = useRef(null);

  const [livePreview, setLivePreview] = useState("");
  const [step, setStep] = useState(1); // 1 = photo, 2 = makeup shades
  const [file, setFile] = useState(null);
  const [image, setImage] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  const [photoConsent, setPhotoConsent] = useState(false);
  const [saveResult, setSaveResult] = useState(false);
  const [savePhoto, setSavePhoto] = useState(false);
  const isLogin = useSelector(selectIsLogin);

  const [lip, setLip] = useState("none");
  const [foundation, setFoundation] = useState("none");
  const [catalog, setCatalog] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [lookCategories, setLookCategories] = useState([]);
  const [look, setLook] = useState("");
  const [bank, setBank] = useState(null);
  const [photoRetentionDays, setPhotoRetentionDays] = useState(null);
  const [referenceSettings, setReferenceSettings] = useState(null);
  const [referenceFile, setReferenceFile] = useState(null);
  const [referenceError, setReferenceError] = useState("");
  const [captureQuality, setCaptureQuality] = useState(null);
  const [cheekColour, setCheekColour] = useState(null);
  const [checkingCapture, setCheckingCapture] = useState(false);
  const [referenceSwatches, setReferenceSwatches] = useState([]);
  const [monk, setMonk] = useState("");
  const [undertone, setUndertone] = useState("");
  const hasReference = Boolean(monk && undertone);
  const [questionnaireAnswers, setQuestionnaireAnswers] = useState({});
  const setQuestionAnswer = (key, value) =>
    setQuestionnaireAnswers((previous) => ({ ...previous, [key]: value }));
  const selectedRecipe = recipes.find(
    (recipe) => `recipe:${recipe.slug}` === look,
  );
  const selectedCategory = lookCategories.find(
    ({ key }) => `category:${key}` === look,
  );
  const category = selectedRecipe?.category || selectedCategory?.key;
  const questions = applicableQuestions(bank, questionnaireAnswers, category);

  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {
    aiAnalyze.event("look", "started");
  }, []);

  useEffect(() => {
    let active = true;
    let revision = 0;
    function refreshLooks() {
      const request = ++revision;
      aiAnalyze
        .shades()
        .then(({ shades }) => {
          if (active && request === revision && Array.isArray(shades))
            setCatalog(shades);
        })
        .catch(() => {
          /* The general colour palette remains available. */
        });
      aiAnalyze
        .config("look")
        .then((answer) => {
          if (active && request === revision) {
            setBank(answer.questionnaire || null);
            setPhotoRetentionDays(answer.photoRetentionDays);
            setReferenceSettings(answer.reference || null);
            if (!answer.reference?.enabled) setReferenceFile(null);
            setReferenceSwatches(
              Array.isArray(answer.referenceSwatches)
                ? answer.referenceSwatches
                : [],
            );
          }
        })
        .catch(() => {});
      aiAnalyze
        .recipes()
        .then((answer) => {
          if (!active || request !== revision || !Array.isArray(answer.recipes))
            return;
          setRecipes(answer.recipes);
          const visible = Array.isArray(answer.categories)
            ? answer.categories
            : [];
          setLookCategories(visible);
          // setLook((current) => {
          //   const valid = current.startsWith("recipe:")
          //     ? answer.recipes.some(({ slug }) => current === `recipe:${slug}`)
          //     : visible.some(({ key }) => current === `category:${key}`);
          //   return valid
          //     ? current
          //     : visible.length
          //       ? `category:${visible[0].key}`
          //       : "";
          // });
          setLook((current) => {
            const valid = answer.recipes.some(
              ({ slug }) => current === `recipe:${slug}`,
            );
            if (valid) return current;
            return answer.recipes.length
              ? `recipe:${answer.recipes[0].slug}`
              : "";
          });
        })
        .catch(() => {
          /* Existing look choices remain visible while the catalog recovers. */
        });
    }
    refreshLooks();
    const interval = window.setInterval(refreshLooks, 300000);
    window.addEventListener("focus", refreshLooks);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshLooks);
    };
  }, []);

  // Keep the built-in shades and add catalog shades after them (no duplicate ids).
  const optionsFor = (role, defaults) => {
    const shades = catalog.filter((shade) => shade.role === role);
    if (!shades.length) return defaults;
    const ids = new Set(defaults.map((d) => d.id));
    return [...defaults, ...shades.filter((s) => !ids.has(s.id))];
  };
  const lips = optionsFor("lipstick", lipColours);
  const foundations = optionsFor("foundation", foundationShades);
  const matchedOptions = (role) => [
    {
      id: "none",
      name: role === "foundation" ? "No foundation" : "No lipstick",
    },
    ...new Map(
      (result?.matchedKit?.steps || [])
        .filter((step) => step.role === role)
        .flatMap(({ chosen, shades }) => [chosen, ...(shades || [])])
        .filter((shade) => /^#[0-9a-f]{6}$/i.test(shade?.hex || ""))
        .map((shade) => {
          const id = shade.variantId || shade.id;
          return [
            id,
            {
              id,
              color: shade.hex,
              name: shade.productName + " · " + shade.label,
              swatchUrl: shade.swatchUrl,
              shadeCode: shade.shadeCode,
            },
          ];
        }),
    ).values(),
  ];
  const matchedLips = matchedOptions("lipstick");
  const matchedFoundations = matchedOptions("foundation");
  const hasMatchedPreview =
    matchedLips.length > 1 || matchedFoundations.length > 1;
  const lipChoice = lips.find(({ id }) => id === lip) || lips[0];
  const foundationChoice =
    foundations.find(({ id }) => id === foundation) || foundations[0];

  // ---------- cleanup ----------
  imageRef.current = image;

  useEffect(() => {
    return () => {
      if (imageRef.current) URL.revokeObjectURL(imageRef.current);
      stopCamera();
    };
  }, []);

  // ---------- image helpers ----------
  const setPhoto = (blob) => {
    setCaptureQuality(null);
    setCheekColour(null);
    if (imageRef.current) URL.revokeObjectURL(imageRef.current);
    setFile(blob);
    setImage(URL.createObjectURL(blob));
  };

  const removePhoto = () => {
    if (imageRef.current) URL.revokeObjectURL(imageRef.current);
    setFile(null);
    setImage(null);
    setResult(null);
  };

  // ---------- camera ----------
  const stopCamera = () => {
    cameraRequest.current += 1;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const openCamera = async () => {
    stopCamera();
    const requestId = cameraRequest.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        toast.error("Camera is not supported on this device");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      if (requestId !== cameraRequest.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      setCameraOpen(true);
    } catch (error) {
      console.error(error);
      toast.error("Allow camera access to take a photo");
    }
  };

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOpen]);

  const closeCamera = () => {
    stopCamera();
    setCameraOpen(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video?.videoWidth) {
      toast.error("Camera is not ready yet");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          toast.error("Could not capture the photo");
          return;
        }
        setPhoto(blob);
        closeCamera();
      },
      "image/jpeg",
      0.9,
    );
  };

  // ---------- upload ----------
  const processFile = (f) => {
    if (!f) return;
    const validationError = validateMediaFile(f);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    setPhoto(f);
    closeCamera();
  };

  const onFileChange = (e) => {
    processFile(e.target.files?.[0]);
    e.target.value = "";
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    processFile(e.dataTransfer.files?.[0]);
  };

  // ---------- navigation ----------
  const goToShades = async () => {
    if (!file || !photoConsent || checkingCapture) return;
    setCheckingCapture(true);
    try {
      const tools = await import("../../utils/captureQuality");
      const frame = await getUploadFrame(file, tools.snapshot);
      const detector = await tools.createCaptureDetector();
      try {
        const quality =
          frame &&
          tools.checkCapture(
            frame,
            detector,
            defaultSkinCapture,
            "front",
            true,
          );
        if (!quality?.accepted) {
          aiAnalyze.event("look", "retakes");
          toast.error(quality?.message || "Unable to check your photo.");
          return;
        }
        if (detector.basic) toast.info(tools.basicCheckNotice);
        setCaptureQuality(quality.score);
        setCheekColour(quality.colour);
      } finally {
        detector.close();
      }
      closeCamera();
      aiAnalyze.event("look", "capture");
      setStep(2);
    } catch {
      toast.error(
        "Unable to check capture quality. Try a supported photo in even light.",
      );
    } finally {
      setCheckingCapture(false);
    }
  };

  const useAnotherPhoto = () => {
    removePhoto();
    setStep(1);
  };

  const handleGenerate = async () => {
    if (!photoConsent || loading) return;
    if (look.startsWith("recipe:") && !selectedRecipe) {
      toast.error("This look is unavailable. Choose another look.");
      return;
    }
    if (selectedRecipe && Boolean(monk || undertone) && !hasReference) {
      toast.error("Choose both a reference tone and an undertone.");
      return;
    }
    if (missingRequired(questions, questionnaireAnswers)) {
      toast.error("Answer the required look questions before continuing.");
      return;
    }
    if (!file) {
      toast.error("Please add an image or video first.");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();

      formData.append("image", file);
      if (captureQuality !== null)
        formData.append("captureQuality", String(captureQuality));
      if (cheekColour) formData.append("cheekColour", cheekColour.join(","));
      if (referenceSettings?.enabled && referenceFile) {
        formData.append("reference", referenceFile);
        formData.append("referenceConsent", "true");
      }
      formData.append("consent", "true");
      formData.append("saveResult", String(isLogin && saveResult));
      formData.append(
        "savePhoto",
        String(
          Boolean(isLogin && saveResult && savePhoto && photoRetentionDays),
        ),
      );
      formData.append("lipColor", lipChoice.name);
      formData.append("foundationShade", foundationChoice.name);
      formData.append(
        "look",
        selectedRecipe?.name || selectedCategory?.name || "Everyday",
      );
      if (category) formData.append("lookCategory", category);
      if (bank) {
        formData.append("questionnaire", JSON.stringify(questionnaireAnswers));
        formData.append("questionRevision", String(bank.revision));
      }
      if (selectedRecipe) {
        formData.append("recipeSlug", selectedRecipe.slug);
        if (hasReference) {
          formData.append("monk", monk);
          formData.append("undertone", undertone);
        }
      }

      aiAnalyze.event("look", "questions");
      const payload = await dispatch(makeupBaseAnalyze(formData)).unwrap();

      if (!payload?.success || !payload?.data) {
        throw new Error(payload?.message || "Makeup analysis failed.");
      }

      aiAnalyze.event("look", "results");
      if (payload.savedAnalysisId === null)
        toast.error("Your result could not be saved to your account.");
      setResult({
        ...payload.data,
        selectedOptions: payload.selectedOptions,
        savedAnalysisId: payload.savedAnalysisId,
        matchToken: payload.matchToken,
      });

      toast.success("Makeup analysis completed.");
    } catch (error) {
      console.error("Makeup Analysis Error:", error);

      toast.error(error?.message || "Unable to analyze your makeup.");
    } finally {
      setLoading(false);
    }
  };

  const onPickLip = (id) => {
    setLip(id);
    setResult(null);
  };

  const onPickFoundation = (id) => {
    setFoundation(id);
    setResult(null);
  };

  const canContinue = Boolean(image && photoConsent && !checkingCapture);
  const canGenerate = Boolean(
    image &&
    photoConsent &&
    !loading &&
    (lipChoice.id !== "none" ||
      foundationChoice.id !== "none" ||
      (selectedRecipe && bank)),
  );

  // ---------- small UI pieces ----------
  const Chip = ({ item, selected, onClick }) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs text-ink transition ${
        selected
          ? "border-mocha bg-sand"
          : "border-line bg-white hover:border-mocha"
      }`}
    >
      <VariantSwatch
        color={item.color}
        image={item.swatchUrl}
        className="size-3.5"
      />
      {item.name}
      {item.shadeCode && ` · ${item.shadeCode}`}
    </button>
  );

  const Notice = ({ children }) => (
    <div className="rounded-md border border-line bg-sand/60 px-4 py-3 text-xs text-muted">
      {children}
    </div>
  );

  // ---------- render ----------
  return (
    <div className="flex max-h-[90vh] w-full flex-col overflow-hidden">
      {/* HEADER */}
      <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4 sm:px-7">
        <h2 className="font-serif text-2xl text-ink">AI Look Advisor</h2>

        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-2 transition hover:bg-sand"
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </div>

      {livePreview && (
        <LiveMakeupPreview
          lips={livePreview === "matched" ? matchedLips : lips}
          foundations={
            livePreview === "matched" ? matchedFoundations : foundations
          }
          initialFoundation={
            livePreview === "matched" ? matchedFoundations[1]?.id : undefined
          }
          onBack={() => setLivePreview("")}
        />
      )}
      {!livePreview && step === 1 && !photoConsent && (
        <div className="min-h-0 overflow-y-auto">
          <LookRecipes
            recipes={recipes}
            categories={lookCategories}
            isLogin={isLogin}
            onAdded={GetBagCount}
          />
          <div className="px-5 pt-3 sm:px-7">
            <button
              type="button"
              onClick={() => setLivePreview("palette")}
              className="rounded-full border border-mocha px-4 py-2 text-sm"
            >
              Try live shades
            </button>
          </div>
          <FaceCaptureConsent
            onAgree={() => {
              aiAnalyze.event("look", "consent");
              setPhotoConsent(true);
            }}
          />
        </div>
      )}
      {!livePreview && step === 1 && photoConsent && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
          <p className="mb-4 text-sm text-muted">
            Use a clear front-facing image or short video in natural light, with
            your face and hair visible. The AI analyzes selected video frames.
          </p>

          {cameraOpen ? (
            <div className="relative overflow-hidden rounded-md bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-[min(260px,30vh)] w-full object-cover"
              />
              <div className="absolute bottom-4 flex w-full justify-center gap-3">
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink"
                >
                  Capture photo
                </button>
                <button
                  type="button"
                  onClick={closeCamera}
                  className="rounded-full bg-black/60 px-5 py-2.5 text-sm text-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : image ? (
            <>
              <div className="overflow-hidden rounded-md border border-line bg-cream">
                {isVideoFile(file) ? (
                  <video
                    src={image}
                    controls
                    playsInline
                    className="h-[min(260px,30vh)] w-full object-contain"
                  />
                ) : (
                  <img
                    src={image}
                    alt="Your uploaded portrait"
                    className="h-[min(260px,30vh)] w-full object-cover object-top"
                  />
                )}
              </div>

              <div className="mt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={openCamera}
                  className="flex items-center gap-2 rounded-md border border-line bg-white px-4 py-2 text-xs text-ink transition hover:bg-cream"
                >
                  <Camera size={14} />
                  Retake photo
                </button>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="flex items-center gap-2 rounded-md border border-line bg-white px-4 py-2 text-xs text-ink transition hover:bg-cream"
                >
                  <Upload size={14} />
                  Upload image or video
                </button>
              </div>

              <div className="mt-3 text-center">
                <button
                  type="button"
                  onClick={removePhoto}
                  className="text-xs text-ink underline underline-offset-4"
                >
                  Remove photo
                </button>
              </div>
            </>
          ) : (
            <>
              <div
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`flex h-[min(260px,30vh)] cursor-pointer flex-col items-center justify-center rounded-md border border-dashed transition ${
                  dragging
                    ? "border-mocha bg-sand"
                    : "border-line bg-cream hover:border-mocha"
                }`}
              >
                <ImagePlus size={28} className="mb-3 text-mocha" />
                <p className="text-sm text-ink">Drag an image or video here</p>
                <p className="mt-1 text-xs text-muted">
                  JPG, PNG, WEBP, MP4, MOV or WEBM · images up to 10 MB, videos
                  up to 50 MB
                </p>
              </div>

              <div className="mt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={openCamera}
                  className="flex items-center gap-2 rounded-md border border-line bg-white px-4 py-2 text-xs text-ink transition hover:bg-cream"
                >
                  <Camera size={14} />
                  Take photo
                </button>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="flex items-center gap-2 rounded-md border border-line bg-white px-4 py-2 text-xs text-ink transition hover:bg-cream"
                >
                  <Upload size={14} />
                  Upload image or video
                </button>
              </div>
            </>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm,video/x-m4v,video/x-msvideo,video/x-matroska,video/3gpp,.mov,.mp4,.webm,.m4v,.avi,.mkv,.3gp"
            hidden
            onChange={onFileChange}
          />

          {!aiAvailable && (
            <div className="mt-4">
              <Notice>
                Upload an image or video and the AI will analyze its visible
                frames.
              </Notice>
            </div>
          )}

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={goToShades}
              disabled={!canContinue}
              className={`rounded-md px-6 py-3 text-sm font-medium transition ${
                canContinue
                  ? "bg-mocha text-white hover:opacity-90"
                  : "cursor-not-allowed bg-mocha/40 text-white"
              }`}
            >
              {checkingCapture ? "Checking capture…" : "Choose makeup shades"}
            </button>
          </div>
        </div>
      )}

      {/* =============================
          STEP 2 - MAKEUP SHADES
      ============================= */}
      {!livePreview && step === 2 && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
          <p className="mb-5 text-sm text-muted">
            Choose a lip colour, a foundation shade, or both. Screen colours are
            approximate.
          </p>

          {/* <label className="mb-4 block text-sm text-ink">
            Look
            <select
              value={look}
              onChange={(event) => {
                setLook(event.target.value);
                setResult(null);
              }}
              className="ml-3 rounded border border-line bg-white p-2"
            >
              {lookCategories.length === 0 && (
                <option value="">Everyday</option>
              )}
              {lookCategories.map(({ key, name }) => (
                <option value={`category:${key}`} key={key}>
                  {name}
                </option>
              ))}
              {lookCategories.map(({ key, name }) => {
                const looks = recipes.filter(
                  ({ category }) => category === key,
                );
                return (
                  looks.length > 0 && (
                    <optgroup key={key} label={name}>
                      {looks.map((recipe) => (
                        <option
                          key={recipe.slug}
                          value={`recipe:${recipe.slug}`}
                        >
                          {recipe.name}
                        </option>
                      ))}
                    </optgroup>
                  )
                );
              })}
              {lookCategories.length === 0 && recipes.length > 0 && (
                <optgroup label="Beige look tutorials">
                  {recipes.map((recipe) => (
                    <option key={recipe.slug} value={`recipe:${recipe.slug}`}>
                      {recipe.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label> */}

          <label className="mb-4 block text-sm text-ink">
            Look
            <select
              value={look}
              onChange={(event) => {
                setLook(event.target.value);
                setResult(null);
              }}
              className="ml-3 rounded border border-line bg-white p-2"
            >
              {recipes.length === 0 && <option value="">Everyday</option>}

              {lookCategories.map(({ key, name }) => {
                const looks = recipes.filter(
                  ({ category }) => category === key,
                );
                return (
                  looks.length > 0 && (
                    <optgroup key={key} label={name}>
                      {looks.map((recipe) => (
                        <option
                          key={recipe.slug}
                          value={`recipe:${recipe.slug}`}
                        >
                          {recipe.name}
                        </option>
                      ))}
                    </optgroup>
                  )
                );
              })}

              {lookCategories.length === 0 && recipes.length > 0 && (
                <optgroup label="Beige look tutorials">
                  {recipes.map((recipe) => (
                    <option key={recipe.slug} value={`recipe:${recipe.slug}`}>
                      {recipe.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>


          
          {selectedRecipe && bank && referenceSwatches.length > 0 && (
            <div className="mb-4 rounded border border-line bg-white p-3 text-sm">
              <h3 className="font-medium">
                Match this look to a reference tone
              </h3>
              <div
                className="mt-2 flex flex-wrap gap-2"
                aria-label="Reference skin tones"
              >
                {referenceSwatches.map((hex, index) => {
                  const value = String(index + 1);
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-label={"Monk tone " + value}
                      aria-pressed={monk === value}
                      className="size-8 rounded-full border border-mocha aria-pressed:ring-2"
                      style={{ backgroundColor: hex }}
                      onClick={() => {
                        setMonk(value);
                        setResult(null);
                      }}
                    />
                  );
                })}
              </div>
              <label className="mt-2 block">
                Undertone
                <select
                  value={undertone}
                  className="ml-2 border border-line bg-white p-2 capitalize"
                  onChange={(event) => {
                    setUndertone(event.target.value);
                    setResult(null);
                  }}
                >
                  <option value="">Choose undertone</option>
                  {["warm", "cool", "neutral", "olive"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="mt-2 text-xs underline"
                onClick={() => {
                  setMonk("");
                  setUndertone("");
                  setResult(null);
                }}
              >
                Clear reference
              </button>
            </div>
          )}
          {referenceSettings?.enabled && (
            <section className="mb-4 rounded border border-line bg-white p-3">
              <label className="block text-sm font-medium">
                Reference makeup photo (optional)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="mt-2 block w-full text-xs"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    setReferenceFile(null);
                    setReferenceError("");
                    setResult(null);
                    if (!file) return;
                    const error = validateMediaFile(file);
                    if (error || isVideoFile(file)) {
                      setReferenceError(
                        "Choose a JPG, PNG, or WEBP photo up to 10 MB.",
                      );
                      return;
                    }
                    setReferenceFile(file);
                  }}
                />
              </label>
              <p className="mt-2 text-xs text-muted">
                {referenceSettings.disclaimer}
              </p>
              {referenceError && (
                <p className="mt-1 text-xs text-red-700" role="alert">
                  {referenceError}
                </p>
              )}
              {referenceFile && (
                <p className="mt-2 text-xs">
                  {referenceFile.name}
                  <button
                    type="button"
                    className="ml-3 underline"
                    onClick={() => {
                      setReferenceFile(null);
                      setResult(null);
                    }}
                  >
                    Remove reference
                  </button>
                </p>
              )}
            </section>
          )}
          {questions.length > 0 && (
            <div className="mb-5 rounded border border-line bg-white p-3">
              <AIQuestionnaire
                questions={questions}
                values={questionnaireAnswers}
                setAnswer={setQuestionAnswer}
              />
            </div>
          )}
          <p className="mb-2 text-xs font-medium text-ink">Lip colour</p>
          <div className="mb-4 flex flex-wrap gap-2">
            {lips.map((item) => (
              <Chip
                key={item.id}
                item={item}
                selected={lip === item.id}
                onClick={() => onPickLip(item.id)}
              />
            ))}
          </div>

          <p className="mb-2 text-xs font-medium text-ink">Foundation</p>
          <div className="mb-5 flex flex-wrap gap-2">
            {foundations.map((item) => (
              <Chip
                key={item.id}
                item={item}
                selected={foundation === item.id}
                onClick={() => onPickFoundation(item.id)}
              />
            ))}
          </div>

          {/* original vs preview */}
          <div className="grid grid-cols-2 overflow-hidden rounded-md bg-sand/60">
            <div className="flex flex-col">
              <span className="px-3 py-2 text-xs text-ink">Original</span>
              <div className="m-2 mt-0 h-[min(210px,24vh)] overflow-hidden rounded-sm bg-white">
                {image &&
                  (isVideoFile(file) ? (
                    <video
                      src={image}
                      controls
                      playsInline
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <img
                      src={image}
                      alt="Original"
                      className="h-full w-full object-cover object-top"
                    />
                  ))}
              </div>
            </div>

            {/* CHANGED: expanded summary panel */}
            <div className="flex flex-col">
              <span className="px-3 py-2 text-xs text-ink">AI analysis</span>
              <div className="m-2 mt-0 h-[min(210px,24vh)] overflow-y-auto rounded-sm bg-white px-3 py-2 text-xs leading-4 text-ink">
                {loading ? (
                  <p className="text-center text-xs text-muted">
                    Analyzing your makeup...
                  </p>
                ) : result ? (
                  <div className="space-y-1.5">
                    <p>
                      <span className="font-semibold">Skin tone:</span>{" "}
                      {result?.skinAnalysis?.visibleSkinTone || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Undertone:</span>{" "}
                      {result?.skinAnalysis?.possibleUndertone || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Confidence:</span>{" "}
                      {result?.skinAnalysis?.confidence || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Selected shade:</span>{" "}
                      {result?.foundationAnalysis?.selectedShade || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Foundation fit:</span>{" "}
                      {result?.foundationAnalysis?.suitability || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Better direction:</span>{" "}
                      {result?.foundationAnalysis?.recommendedShadeDirection ||
                        "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Coverage:</span>{" "}
                      {result?.foundationAnalysis?.coverage || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Finish:</span>{" "}
                      {result?.foundationAnalysis?.finish || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Lip match:</span>{" "}
                      {result?.lipColorAnalysis?.compatibility || "—"}
                    </p>
                  </div>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <Sparkles size={22} className="mb-2 text-mocha/60" />
                    <p className="text-xs text-muted">
                      Your analysis will appear here.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* CHANGED: render every field from the response */}
          {result && !loading && (
            <div className="mt-4 space-y-4 rounded-md border border-line bg-white px-4 py-4 text-xs leading-5 text-ink">
              {/* ===== SELECTED OPTIONS ===== */}
              {result?.selectedOptions && (
                <section>
                  <h4 className="mb-1 text-sm font-semibold text-ink">
                    Selected options
                  </h4>
                  <p>
                    <span className="font-semibold">Lip:</span>{" "}
                    {result.selectedOptions.lipColor || "—"}
                  </p>
                  <p>
                    <span className="font-semibold">Foundation:</span>{" "}
                    {result.selectedOptions.foundationShade || "—"}
                  </p>
                </section>
              )}

              {/* ===== SKIN ANALYSIS ===== */}
              <section>
                <h4 className="mb-2 text-sm font-semibold text-ink">
                  Skin analysis
                </h4>
                <div className="space-y-1">
                  <p>
                    <span className="font-semibold">Visible skin tone:</span>{" "}
                    {result?.skinAnalysis?.visibleSkinTone || "—"}
                  </p>
                  <p>
                    <span className="font-semibold">Possible undertone:</span>{" "}
                    {result?.skinAnalysis?.possibleUndertone || "—"}
                  </p>
                  <p>
                    <span className="font-semibold">Confidence:</span>{" "}
                    {result?.skinAnalysis?.confidence || "—"}
                  </p>
                  {result?.skinAnalysis?.observation && (
                    <p>
                      <span className="font-semibold">Observation:</span>{" "}
                      {result.skinAnalysis.observation}
                    </p>
                  )}
                </div>
              </section>

              {/* ===== FOUNDATION ANALYSIS ===== */}
              <section>
                <h4 className="mb-2 text-sm font-semibold text-ink">
                  Foundation analysis
                </h4>
                <div className="space-y-1">
                  <p>
                    <span className="font-semibold">Selected shade:</span>{" "}
                    {result?.foundationAnalysis?.selectedShade || "—"}
                  </p>
                  <p>
                    <span className="font-semibold">Suitability:</span>{" "}
                    {result?.foundationAnalysis?.suitability || "—"}
                  </p>
                  <p>
                    <span className="font-semibold">
                      Recommended direction:
                    </span>{" "}
                    {result?.foundationAnalysis?.recommendedShadeDirection ||
                      "—"}
                  </p>
                  <p>
                    <span className="font-semibold">Coverage:</span>{" "}
                    {result?.foundationAnalysis?.coverage || "—"}
                  </p>
                  <p>
                    <span className="font-semibold">Finish:</span>{" "}
                    {result?.foundationAnalysis?.finish || "—"}
                  </p>
                  {result?.foundationAnalysis?.reason && (
                    <p>
                      <span className="font-semibold">Reason:</span>{" "}
                      {result.foundationAnalysis.reason}
                    </p>
                  )}
                </div>
              </section>

              {/* ===== MAKEUP RECOMMENDATIONS ===== */}
              {result?.makeupRecommendations && (
                <section>
                  <h4 className="mb-2 text-sm font-semibold text-ink">
                    Makeup recommendations
                  </h4>

                  <div className="space-y-3">
                    {result.makeupRecommendations.primer && (
                      <div className="rounded-sm bg-cream px-3 py-2">
                        <p className="font-semibold">Primer</p>
                        {result.makeupRecommendations.primer.type && (
                          <p>
                            <span className="font-semibold">Type:</span>{" "}
                            {result.makeupRecommendations.primer.type}
                          </p>
                        )}
                        {result.makeupRecommendations.primer.reason && (
                          <p>
                            <span className="font-semibold">Why:</span>{" "}
                            {result.makeupRecommendations.primer.reason}
                          </p>
                        )}
                      </div>
                    )}

                    {result.makeupRecommendations.concealer && (
                      <div className="rounded-sm bg-cream px-3 py-2">
                        <p className="font-semibold">Concealer</p>
                        {result.makeupRecommendations.concealer
                          .shadeDirection && (
                          <p>
                            <span className="font-semibold">Shade:</span>{" "}
                            {
                              result.makeupRecommendations.concealer
                                .shadeDirection
                            }
                          </p>
                        )}
                        {result.makeupRecommendations.concealer.type && (
                          <p>
                            <span className="font-semibold">Type:</span>{" "}
                            {result.makeupRecommendations.concealer.type}
                          </p>
                        )}
                        {result.makeupRecommendations.concealer.application && (
                          <p>
                            <span className="font-semibold">Application:</span>{" "}
                            {result.makeupRecommendations.concealer.application}
                          </p>
                        )}
                      </div>
                    )}

                    {result.makeupRecommendations.colorCorrector && (
                      <div className="rounded-sm bg-cream px-3 py-2">
                        <p className="font-semibold">Colour corrector</p>
                        {result.makeupRecommendations.colorCorrector
                          .recommended && (
                          <p>
                            <span className="font-semibold">Recommended:</span>{" "}
                            {
                              result.makeupRecommendations.colorCorrector
                                .recommended
                            }
                          </p>
                        )}
                        {result.makeupRecommendations.colorCorrector.reason && (
                          <p>
                            <span className="font-semibold">Why:</span>{" "}
                            {result.makeupRecommendations.colorCorrector.reason}
                          </p>
                        )}
                      </div>
                    )}

                    {result.makeupRecommendations.foundation && (
                      <div className="rounded-sm bg-cream px-3 py-2">
                        <p className="font-semibold">Foundation</p>
                        {result.makeupRecommendations.foundation
                          .recommendation && (
                          <p>
                            <span className="font-semibold">
                              Recommendation:
                            </span>{" "}
                            {
                              result.makeupRecommendations.foundation
                                .recommendation
                            }
                          </p>
                        )}
                        {result.makeupRecommendations.foundation
                          .application && (
                          <p>
                            <span className="font-semibold">Application:</span>{" "}
                            {
                              result.makeupRecommendations.foundation
                                .application
                            }
                          </p>
                        )}
                      </div>
                    )}

                    {result.makeupRecommendations.settingPowder && (
                      <div className="rounded-sm bg-cream px-3 py-2">
                        <p className="font-semibold">Setting powder</p>
                        {result.makeupRecommendations.settingPowder.shade && (
                          <p>
                            <span className="font-semibold">Shade:</span>{" "}
                            {result.makeupRecommendations.settingPowder.shade}
                          </p>
                        )}
                        {result.makeupRecommendations.settingPowder.type && (
                          <p>
                            <span className="font-semibold">Type:</span>{" "}
                            {result.makeupRecommendations.settingPowder.type}
                          </p>
                        )}
                      </div>
                    )}

                    {result.makeupRecommendations.blush && (
                      <div className="rounded-sm bg-cream px-3 py-2">
                        <p className="font-semibold">Blush</p>
                        {Array.isArray(
                          result.makeupRecommendations.blush.recommendedColors,
                        ) &&
                          result.makeupRecommendations.blush.recommendedColors
                            .length > 0 && (
                            <p>
                              <span className="font-semibold">Colours:</span>{" "}
                              {result.makeupRecommendations.blush.recommendedColors.join(
                                ", ",
                              )}
                            </p>
                          )}
                        {result.makeupRecommendations.blush.reason && (
                          <p>
                            <span className="font-semibold">Why:</span>{" "}
                            {result.makeupRecommendations.blush.reason}
                          </p>
                        )}
                      </div>
                    )}

                    {result.makeupRecommendations.bronzer && (
                      <div className="rounded-sm bg-cream px-3 py-2">
                        <p className="font-semibold">Bronzer</p>
                        {result.makeupRecommendations.bronzer
                          .shadeDirection && (
                          <p>
                            <span className="font-semibold">Shade:</span>{" "}
                            {
                              result.makeupRecommendations.bronzer
                                .shadeDirection
                            }
                          </p>
                        )}
                        {result.makeupRecommendations.bronzer.application && (
                          <p>
                            <span className="font-semibold">Application:</span>{" "}
                            {result.makeupRecommendations.bronzer.application}
                          </p>
                        )}
                      </div>
                    )}

                    {result.makeupRecommendations.highlighter && (
                      <div className="rounded-sm bg-cream px-3 py-2">
                        <p className="font-semibold">Highlighter</p>
                        {result.makeupRecommendations.highlighter
                          .recommendedColors && (
                          <p>
                            <span className="font-semibold">Colours:</span>{" "}
                            {
                              result.makeupRecommendations.highlighter
                                .recommendedColors
                            }
                          </p>
                        )}
                        {result.makeupRecommendations.highlighter
                          .application && (
                          <p>
                            <span className="font-semibold">Application:</span>{" "}
                            {
                              result.makeupRecommendations.highlighter
                                .application
                            }
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* ===== LIP COLOUR ANALYSIS ===== */}
              {result?.lipColorAnalysis && (
                <section>
                  <h4 className="mb-2 text-sm font-semibold text-ink">
                    Lip colour analysis
                  </h4>
                  <div className="space-y-1">
                    <p>
                      <span className="font-semibold">Selected colour:</span>{" "}
                      {result.lipColorAnalysis.selectedColor || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Compatibility:</span>{" "}
                      {result.lipColorAnalysis.compatibility || "—"}
                    </p>
                    {result.lipColorAnalysis.baseMakeupAdjustment && (
                      <p>
                        <span className="font-semibold">Base adjustment:</span>{" "}
                        {result.lipColorAnalysis.baseMakeupAdjustment}
                      </p>
                    )}
                  </div>
                </section>
              )}

              {/* ===== COMPLETE ROUTINE ===== */}
              {Array.isArray(result?.completeRoutine) &&
                result.completeRoutine.length > 0 && (
                  <section>
                    <h4 className="mb-2 text-sm font-semibold text-ink">
                      Complete routine
                    </h4>
                    <ol className="list-decimal space-y-1 pl-5">
                      {result.completeRoutine.map((s, i) => (
                        <li key={i}>
                          <span className="font-semibold">
                            {s.productType || `Step ${s.step ?? i + 1}`}:
                          </span>{" "}
                          {s.instruction || "—"}
                        </li>
                      ))}
                    </ol>
                  </section>
                )}

              {/* ===== FINAL SUGGESTION ===== */}
              {result?.finalSuggestion && (
                <section>
                  <h4 className="mb-1 text-sm font-semibold text-ink">
                    Final suggestion
                  </h4>
                  <p>{result.finalSuggestion}</p>
                </section>
              )}

              {/* ===== IMAGE LIMITATIONS ===== */}
              {result?.imageLimitations && (
                <section>
                  <h4 className="mb-1 text-sm font-semibold text-ink">
                    Image limitations
                  </h4>
                  <p className="text-muted">{result.imageLimitations}</p>
                </section>
              )}
            </div>
          )}

          <p className="mt-4 text-xs leading-5 text-muted">
            AI may alter image details. Colours vary with lighting and screens;
            this is not an exact shade match.
          </p>

          {Object.keys(result?.referenceStyle || {}).length > 0 && (
            <section className="my-4 rounded border border-line bg-white p-3 text-sm">
              <h3 className="font-medium">Reference makeup</h3>
              <ul className="mt-2 space-y-1">
                {Object.entries(result.referenceStyle).map(([key, value]) => (
                  <li key={key}>
                    {
                      {
                        lipColor: "Lip colour",
                        eyeColor: "Eye colour",
                        blushColor: "Blush colour",
                        linerStyle: "Liner style",
                        finish: "Finish",
                      }[key]
                    }{" "}
                    · {value}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {result?.matchedKit && (
            <LookMatchedKit
              kit={result.matchedKit}
              recipeSlug={result.selectedOptions.recipeSlug}
              scanId={result.savedAnalysisId}
              token={result.matchToken}
              isLogin={isLogin}
              onAdded={GetBagCount}
            />
          )}
          {hasMatchedPreview && (
            <button
              type="button"
              className="border border-mocha px-3 py-2 text-sm"
              onClick={() => setLivePreview("matched")}
            >
              Try matched shades live
            </button>
          )}
          {result?.selectedOptions?.recipeSlug && !result.matchedKit && (
            <LookRecipes
              recipes={recipes.filter(
                (recipe) => recipe.slug === result.selectedOptions.recipeSlug,
              )}
              categories={lookCategories}
              isLogin={isLogin}
              scanId={result.savedAnalysisId}
              ownedRoles={result.selectedOptions.ownedRoles}
              onAdded={GetBagCount}
            />
          )}

          {isLogin && (
            <ScanSaveConsent
              saveResult={saveResult}
              setSaveResult={setSaveResult}
              savePhoto={savePhoto}
              setSavePhoto={setSavePhoto}
              photoDays={photoRetentionDays}
            />
          )}

          <div className="mt-5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-sm text-ink underline underline-offset-4"
            >
              Back
            </button>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={!canGenerate}
              className={`flex items-center gap-2 rounded-md px-6 py-3 text-sm font-medium transition ${
                canGenerate
                  ? "bg-mocha text-white hover:opacity-90"
                  : "cursor-not-allowed bg-mocha/40 text-white"
              }`}
            >
              <Sparkles size={15} />
              {loading ? "Analyzing..." : "Generate AI preview"}
            </button>
          </div>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={useAnotherPhoto}
              className="text-xs text-ink underline underline-offset-4"
            >
              Use another photo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
