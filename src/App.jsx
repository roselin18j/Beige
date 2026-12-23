
import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { getallProduct } from "./data/products.js";
import { toast } from "sonner";
import Header from "./components/Header.jsx";
import CmsHome from "./components/CmsHome.jsx";
import Footer from "./components/Footer.jsx";
import Modal from "./components/Modal.jsx";
import { useDispatch, useSelector } from "react-redux";
import { AppProvider } from "./context/AppContext.jsx";
import { aiAnalyze } from "./api/Aianalyze";
import { UserAuthApi } from "./api/userAuth";
import { useLocation, useNavigate } from "react-router-dom";
import ProductSeo from "./components/ProductSeo.jsx";
import { onFocusRefresh } from "./utils/onFocusRefresh.js";
import { Wishlist, cartList } from "./redux/slices/commonSlice.jsx";
import {
  resetAuth,
  updateAuthUser,
  selectAuthUser,
  selectIsLogin,
} from "./redux/slices/authSlices.jsx";

// Loaded when first opened, so the shop page starts with less JavaScript.
const CartModal = lazy(() => import("./components/modals/CartModal.jsx"));
const WishlistModal = lazy(() => import("./components/modals/WishlistModal.jsx"));
const ProductModal = lazy(() => import("./components/modals/ProductModal.jsx"));
const SkinTestModal = lazy(() => import("./components/modals/SkinTestModal.jsx"));
const TryOnModal = lazy(() => import("./components/modals/TryOnModal"));

const aiFields = { skinTest: "skinEnabled", tryOn: "lookEnabled" };

export default function App() {

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  // /products/<slug or id> shows that product; the address follows the product view.
  const productRef = (() => {
    const match = location.pathname.match(/^\/products\/([^/]+)\/?$/);
    if (!match) return null;
    try { return decodeURIComponent(match[1]); } catch { return null; }
  })();

  const userData = useSelector(selectAuthUser);
  const isLogin = useSelector(selectIsLogin);
  const [bagCount, setBagCount] = useState(0);
  const userId = userData?.id || userData?._id;
  const [category, setCategory] = useState("All products");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState({});
  const [products, setProducts] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [modal, setModal] = useState(null);
  const [aiAvailability, setAiAvailability] = useState(null);

  useEffect(() => {
    let active = true;
    let version = 0;
    const refresh = async () => {
      const request = ++version;
      try {
        const config = await aiAnalyze.config();
        if (!active || request !== version) return;
        setAiAvailability(config);
        setModal((current) => {
          const field = aiFields[current?.type];
          return field && config[field] !== true ? null : current;
        });
      } catch {
        if (active && request === version) setAiAvailability(null);
      }
    };
    refresh();
    // The availability stream reports changes at once; polling is only a fallback.
    const interval = window.setInterval(refresh, 300000);
    const unsubscribe = aiAnalyze.subscribeAvailability((status) => {
      if (!active || typeof status?.skinEnabled !== "boolean" || typeof status?.lookEnabled !== "boolean") return;
      setAiAvailability((current) => current ? { ...current, ...status } : current);
      setModal((current) => {
        const field = aiFields[current?.type];
        return field && !status[field] ? null : current;
      });
      void refresh();
    });
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      unsubscribe();
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, []);


  const GetBagCount = async () => {
    try {
      const payload = {
        userid: userId,
        type: "get",
      };

      const res = await dispatch(cartList(payload)).unwrap();

      const cartRecords = res?.data?.product || [];

      setBagCount(cartRecords.length);


    } catch (error) {
      console.log("Bag Count Error:", error);
    }
  };



  useEffect(() => {
    const GetWishList = async () => {
      try {
        const payload = {
          type: "get",
          userId,
          email: userData?.email,
        };

        const res = await dispatch(Wishlist(payload)).unwrap();

        const wishlistRecords = res?.data || [];

        setWishlist(
          wishlistRecords.map((item) => String(item.productId))
        );


      } catch (error) {
        console.log("Wishlist error:", error);
      }
    };

    if (!isLogin || !userId) {
      setWishlist([]);
      return;
    }

    GetWishList();
  }, [dispatch, userId, isLogin]);


  useEffect(() => {
    if (isLogin && userId) {
      GetBagCount();
    } else {
      setBagCount(0);
    }
  }, [dispatch, userId, isLogin]);


  const user = userData;

  useEffect(() => {
    let active = true;
    let revision = 0;
    function refreshProducts() {
      const request = ++revision;
      getallProduct().then((loadedProducts) => {
        if (active && request === revision) setProducts(loadedProducts);
      }).catch(() => { /* Keep the current catalog during a refresh failure. */ });
    }
    refreshProducts();
    const stopRefresh = onFocusRefresh(refreshProducts);
    return () => {
      active = false;
      stopRefresh();
    };
  }, []);


  // Links in emails (re-scan reminder, AI results ready) open a modal with ?open=skin-test.
  // AI modals open only once availability has loaded.
  const [linkedModal, setLinkedModal] = useState(() =>
    ({ "skin-test": "skinTest", "try-on": "tryOn", "saved-assessments": "analyses" })[new URLSearchParams(window.location.search).get("open")] || null);
  useEffect(() => {
    if (!linkedModal || (["skinTest", "tryOn"].includes(linkedModal) && !aiAvailability)) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("open");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    setLinkedModal(null);
    open(linkedModal);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedModal, aiAvailability]);

  const accountModalIds = [
    "accountModal",
    "pastOrderModal",
    "wishlistModal",
    "analyses",
  ];

  const productUrl = (id) => {
    const product = products.find((item) => String(item.id) === String(id));
    return `/products/${encodeURIComponent(product?.slug || id)}`;
  };

  const open = (type, productId, options = {}) => {
    const field = aiFields[type];
    if (field && aiAvailability?.[field] !== true) return;
    if (type === "product") {
      // Closing returns to the page the shopper was on before the first product they opened.
      const returnTo = productRef ? location.state?.returnTo || "/" : location.pathname + location.search;
      navigate(productUrl(productId), { state: { returnTo, scanId: options.scanId } });
      return;
    }
    if (productRef) navigate("/", { replace: true });
    if (accountModalIds.includes(type)) {
      setModal({
        type: "account",
        activeTab: type,
      });

      return;
    }

    setModal({ type, productId, scanId: options.scanId });
  };

  const close = () => {
    if (productRef) {
      // Back to where the shopper came from, or to the home page for a shared link.
      navigate(location.state?.returnTo || "/", { replace: true });
    }
    setModal(null);
  };

  // Opens (or closes) the product view when the address changes, including browser back/forward.
  useEffect(() => {
    if (!productRef) {
      setModal((current) => (current?.type === "product" ? null : current));
      return;
    }
    if (!products.length) return;
    const product = products.find((item) => item.slug === productRef) || products.find((item) => String(item.id) === productRef);
    if (!product) {
      toast.error("This product is not available.");
      navigate("/", { replace: true });
      return;
    }
    const scanId = location.state?.scanId;
    setModal((current) => current?.type === "product" && current.productId === product.id && current.scanId === scanId
      ? current : { type: "product", productId: product.id, scanId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productRef, products]);


  const addToCart = (productId, variantId, quantity = 1, variantSnapshot) => {

    if (
      typeof productId === "object" ||
      typeof variantId === "object"
    ) {

      return false;
    }

    const normalizedProductId = String(productId);
    const normalizedVariantId = String(variantId);

    // Validate product and variant
    const product = products.find(
      (item) => String(item.id) === normalizedProductId
    );

    // ProductModal refreshes the authoritative variant list separately. Its IDs
    // can differ from the older/synthetic variants in the product-list cache.
    const variant = product?.variants?.find(
      (item) => String(item.id) === normalizedVariantId
    ) || (String(variantSnapshot?.id) === normalizedVariantId ? variantSnapshot : null);

    if (!product || !variant || quantity < 1) {
      console.error("Invalid product or variant:", {
        productId,
        variantId,
        quantity,
      });

      return false;
    }

    const key = `${normalizedProductId}:${normalizedVariantId}`;

    setCart((current) => ({
      ...current,
      [key]: (Number(current[key]) || 0) + Number(quantity),
    }));

    return true;
  };


  const addDefaultVariant = (productId, openCart = true) => {
    const product = products.find(
      (item) => String(item.id) === String(productId)
    );

    if (!product) {
      console.error("Product not found:", productId);
      return false;
    }

    const variant = product.variants?.[0];

    if (!variant) {
      console.error("Product has no variants:", product.name);
      return false;
    }

    const success = addToCart(
      product.id,
      variant.id,
      1
    );

    if (!success) return false;

    if (openCart) {
      open("cart");
    }

    return true;
  };


  const addWishlistDefaultVariant = (productId) => {
    const success = addDefaultVariant(productId, false);

    if (success) {
      open("cart");
    }

    return success;
  };

  const removeFromCart = (key) => {
    setCart((current) => {
      const next = { ...current };

      delete next[key];

      return next;
    });
  };

  const updateCartQuantity = (key, quantity) => {
    const nextQuantity = Number(quantity);

    if (!Number.isFinite(nextQuantity) || nextQuantity < 1) {
      return;
    }

    setCart((current) => ({
      ...current,
      [key]: nextQuantity,
    }));
  };


  const toggleWishlist = (id) => {
    setWishlist((current) =>
      current.includes(String(id))
        ? current.filter((itemId) => itemId !== String(id))
        : [...current, String(id)]
    );
  };

  const handleLogout = async () => {
    try {
      await UserAuthApi.logout();
    } catch (error) {
      toast.error(error?.message || "Unable to sign out.");
      return;
    }
    dispatch(resetAuth());
    setCart({});
    close();
    navigate("/login");
  };

  const handleUpdateProfile = async (profileData) => {
    const response = await UserAuthApi.profileUpdate(profileData);
    if (!response?.status || !response.user) {
      throw new Error(response?.message || "Unable to update your profile.");
    }
    dispatch(updateAuthUser(response.user));
  };

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return products.filter(
      (product) =>
        (category === "All products" ||
          product.category === category) &&
        [product.name, product.category, product.description].some((value) => value?.toLowerCase().includes(term))
    );
  }, [category, search, products]);

  const categories = useMemo(
    () => ["All products", ...new Set(products.map((product) => product.category).filter(Boolean))],
    [products]
  );

  const addSkinRecommendation = async (recommendation, scanId) => {
    if (!isLogin || !userId) {
      toast.error("Sign in to add recommendations to your bag.");
      return false;
    }
    const productId = recommendation?._id;
    if (!productId) return false;
    try {
      await dispatch(cartList({ productid: productId, quantity: 1, type: "post", scanId })).unwrap();
      await GetBagCount();
      return true;
    } catch (error) {
      toast.error(error?.message || "Unable to add the product to your bag.");
      return false;
    }
  };

  const contextValue = {
    bagCount, wishlist, category, setCategory, search, setSearch,
    products, visibleProducts, categories, cart, user,
    modal, aiAvailability, open, close, addToCart, addDefaultVariant, addWishlistDefaultVariant,
    removeFromCart, updateCartQuantity, toggleWishlist, GetBagCount,
    onSkinRecommendation: addSkinRecommendation, handleLogout, handleUpdateProfile,
  };



  const renderModal = () => {
    switch (modal?.type) {

      case "cart":
        return (
          <CartModal />
        );

      case "account":
        return (
          <WishlistModal initialTab={modal.activeTab} />
        );


      case "product":
        return (
          <>
            <ProductSeo product={products.find((item) => String(item.id) === String(modal.productId))} />
            <ProductModal productId={modal.productId} scanId={modal.scanId} />
          </>
        );


      case "skinTest":
        return (
          <SkinTestModal />
        );


      case "tryOn":
        return <TryOnModal />;


      default:
        return null;
    }
  };


  return (
    <AppProvider value={contextValue}>
      <Header />

      <CmsHome />

      <Footer />



      <Modal
        isOpen={!!modal}
        onClose={close}
        size={
          modal?.type === "product"
            ? "lg"
            : modal?.type === "tryOn"
              ? "md"
              : "md"
        }
      >
        <Suspense fallback={<p role="status" className="p-10 text-center text-sm text-muted">Loading…</p>}>
          {renderModal()}
        </Suspense>
      </Modal>


    </AppProvider>
  );
}
