import { useEffect, useState, useContext } from "react";
import { usersApi } from "../../api";
import { useLocation, useNavigate } from "react-router-dom";
import AuthContext from "../../../../contexts/AuthContext";
import { useLocale } from "../../../../contexts/LocaleContext";
import { sellerApi } from "@/features/seller/api";
import {
  normalizeSellerList,
  sellerName,
} from "@/features/seller/utils/assignment";
import { Field, Select } from "@/shared/ui";
import UserForm from "../../components/UserForm";

function CreateUser() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user: creator } = useContext(AuthContext);
  const { t } = useLocale();
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  // The seller clients page sends its seller so the new client joins that
  // portfolio instead of the admin's.
  const contextSellerId = location.state?.sellerId;
  const fromClients = location.state?.from === "clients";
  const [sellers, setSellers] = useState([]);
  const [sellerChoice, setSellerChoice] = useState(
    contextSellerId ? String(contextSellerId) : ""
  );

  // Only sellers own a client book, so an admin creating a client from the
  // unfiltered client list must say which seller will own it.
  const needsSeller =
    fromClients && !contextSellerId && creator?.role === "admin";

  useEffect(() => {
    if (!needsSeller) return undefined;
    let active = true;
    sellerApi
      .listSellers()
      .then((data) => {
        if (active) setSellers(normalizeSellerList(data));
      })
      .catch(() => {
        if (active) setSellers([]);
      });
    return () => {
      active = false;
    };
  }, [needsSeller]);

  const effectiveSellerId = contextSellerId || (needsSeller ? sellerChoice : "");

  const handleSubmit = async (formData, imageFile) => {
    setError(null);
    const safeRole = creator?.role === "admin" ? formData.role : "user";
    if (needsSeller && safeRole === "user" && !sellerChoice) {
      setError(t("users.clients.sellerRequired"));
      return;
    }
    setSubmitting(true);
    try {
      // Map to PascalCase for the backend validator (omit Password if empty - backend generates)
      const payload = {
        FullName: formData.full_name,
        Email: formData.email,
        Phone: formData.phone,
        Identity: formData.identity.replace(/\D/g, ""),
        RTN: formData.rtn.replace(/\D/g, ""),
        Address: formData.address,
        Role: safeRole,
        CreatedBy: creator?.id,
      };
      if (effectiveSellerId && safeRole === "user") {
        payload.seller_id = Number(effectiveSellerId);
      }
      if (formData.password !== "") {
        payload.Password = formData.password;
      }

      const successBody = await usersApi.create(payload);
      const newUserId =
        successBody?.id || successBody?.user?.id || successBody?.data?.id;

      if (imageFile && newUserId) {
        const formDataImage = new FormData();
        formDataImage.append("image", imageFile);
        try {
          await usersApi.uploadPicture(newUserId, formDataImage);
        } catch (imgErr) {
          console.error("Failed to upload profile picture", imgErr);
          // Don't throw error here to allow user creation to succeed
        }
      }

      if (effectiveSellerId && safeRole === "user") {
        navigate(`/users/${effectiveSellerId}/clients`);
      } else if (newUserId) {
        navigate(`/settings/user/${newUserId}`);
      } else {
        navigate("/users");
      }
    } catch (err) {
      const msg =
        err.errors
          ? err.errors.join(", ")
          : err.message || t("users.errorCreatingUser");
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen w-full bg-canvas px-6 pb-6 page-shell xl:px-[48px] xl:pb-[48px]">
      <div className="mx-auto max-w-4xl space-y-4">
        <header>
          <h1 className="text-page font-bold tracking-tight text-ink">
            {t("users.createUserTitle")}
          </h1>
          <p className="mt-1 text-body text-ink-3">
            {t("users.subtitle") || "Fill in the details to create a new user"}
          </p>
        </header>

        {needsSeller && (
          <div className="rounded-card border border-line bg-surface p-4">
            <Field
              label={t("users.clients.newSeller")}
              hint={t("users.clients.sellerRequiredHint")}
              required
            >
              <Select
                value={sellerChoice}
                onChange={(event) => setSellerChoice(event.target.value)}
              >
                <option value="">{t("users.clients.chooseSeller")}</option>
                {sellers.map((seller) => (
                  <option key={seller.id} value={seller.id}>
                    {sellerName(seller)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        <UserForm
          onSubmit={handleSubmit}
          error={error}
          submitting={submitting}
          creatorRole={creator?.role}
          creatorName={creator?.full_name}
        />
      </div>
    </main>
  );
}

export default CreateUser;
