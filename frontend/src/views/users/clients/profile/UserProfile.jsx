import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import styled from "styled-components";
import { loginSuccess } from "../../../../actions/authActions";
import { PhoneInput } from "../../../../components/PhoneInput";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");

export const UserProfile = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const [form, setForm] = useState({
    name: "",
    lastname: "",
    email: "",
    phone: "",
    city: "",
    address: "",
    currentPassword: "",
    password: "",
    confirmPassword: "",
  });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      name: user.name || "",
      lastname: user.lastname || "",
      email: user.email || "",
      phone: user.phone || "",
      city: user.city || "",
      address: user.address || "",
    }));
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", text: "" });

    if (form.password && form.password !== form.confirmPassword) {
      setStatus({ type: "error", text: "Las contraseñas no coinciden." });
      return;
    }

    const token = localStorage.getItem("tokenUser") || sessionStorage.getItem("tokenUser");
    if (!token) {
      setStatus({ type: "error", text: "Sesión expirada. Inicia sesión nuevamente." });
      return;
    }

    setBusy(true);
    try {
      const payload = {
        name: form.name,
        lastname: form.lastname,
        email: form.email,
        phone: form.phone,
        city: form.city,
        address: form.address,
        currentPassword: form.currentPassword,
        ...(form.password ? { password: form.password } : {}),
      };
      const { data } = await axios.put(`${API}/users/auth/profile`, payload, {
        headers: { "x-token": token },
      });

      if (data.token) {
        if (localStorage.getItem("tokenUser")) localStorage.setItem("tokenUser", data.token);
        if (sessionStorage.getItem("tokenUser")) sessionStorage.setItem("tokenUser", data.token);
      }
      dispatch(
        loginSuccess({
          id: data.id,
          name: data.name,
          lastname: data.lastname,
          email: data.email,
          phone: data.phone,
          city: data.city,
          address: data.address,
          role: data.role,
        })
      );
      setForm((prev) => ({ ...prev, currentPassword: "", password: "", confirmPassword: "" }));
      setStatus({ type: "success", text: data.msg || "Tus datos se actualizaron correctamente." });
    } catch (err) {
      setStatus({
        type: "error",
        text: err.response?.data?.msg || "No se pudieron guardar los cambios.",
      });
    } finally {
      setBusy(false);
    }
  };

  const initials = ((form.name[0] || "C") + (form.lastname[0] || "")).toUpperCase();

  return (
    <ProfileWrapper className="cp-dashboard">
      <section className="cp-panel profile-header">
        <span className="profile-avatar">{initials}</span>
        <div>
          <h1>Mi perfil</h1>
          <p>Actualiza tus datos personales y de contacto para tus compras y entregas.</p>
        </div>
      </section>

      <section className="cp-panel">
        <form className="profile-form" onSubmit={handleSubmit}>
          <div className="profile-grid">
            <label>
              <span>Nombre *</span>
              <input name="name" required maxLength={100} value={form.name} onChange={handleChange} />
            </label>
            <label>
              <span>Apellido *</span>
              <input name="lastname" required maxLength={100} value={form.lastname} onChange={handleChange} />
            </label>
            <label>
              <span>Correo electrónico *</span>
              <input name="email" type="email" required maxLength={254} value={form.email} onChange={handleChange} />
            </label>
            <label>
              <span>Teléfono *</span>
              <PhoneInput name="phone" required value={form.phone} onChange={handleChange} />
            </label>
            <label>
              <span>Ciudad</span>
              <input name="city" maxLength={100} value={form.city} onChange={handleChange} />
            </label>
            <label>
              <span>Dirección</span>
              <input name="address" maxLength={200} value={form.address} onChange={handleChange} />
            </label>
          </div>

          <div className="profile-divider" />
          <h2>Confirma tu identidad</h2>
          <div className="profile-grid">
            <label>
              <span>Contraseña actual *</span>
              <input name="currentPassword" type="password" required autoComplete="current-password"
                value={form.currentPassword} onChange={handleChange} />
            </label>
          </div>
          <div className="profile-divider" />
          <h2>Cambiar contraseña (opcional)</h2>
          <div className="profile-grid">
            <label>
              <span>Nueva contraseña</span>
              <input
                name="password"
                type="password"
                minLength={7}
                placeholder="Mínimo 7 caracteres"
                value={form.password}
                onChange={handleChange}
              />
            </label>
            <label>
              <span>Confirmar contraseña</span>
              <input
                name="confirmPassword"
                type="password"
                minLength={7}
                placeholder="Repite la nueva contraseña"
                value={form.confirmPassword}
                onChange={handleChange}
              />
            </label>
          </div>

          {status.text && (
            <p className={status.type === "error" ? "profile-msg error" : "profile-msg success"} role="status">
              {status.text}
            </p>
          )}

          <div className="profile-actions">
            <button type="submit" disabled={busy}>
              {busy ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </section>
    </ProfileWrapper>
  );
};

const ProfileWrapper = styled.div`
  .profile-header {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .profile-header h1 {
    font-size: 24px;
    font-weight: 800;
    color: #FFFFFF;
    margin: 0;
  }
  .profile-header p {
    color: #9CA3AF;
    margin: 4px 0 0;
  }
  .profile-avatar {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: rgba(255, 193, 7, 0.14);
    border: 1px solid rgba(255, 193, 7, 0.35);
    color: #FFC107;
    font-size: 20px;
    font-weight: 800;
    flex-shrink: 0;
  }
  .profile-form {
    display: grid;
    gap: 16px;
  }
  .profile-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
  .profile-grid label {
    display: grid;
    gap: 6px;
    color: #C7C7CF;
  }
  .profile-form .profile-grid span {
    font-size: 13px;
    font-weight: 600;
    color: #C7C7CF;
  }
  .profile-form .profile-grid input {
    width: 100%;
    min-width: 0;
    padding: 10px 12px;
    border: 1px solid #2E333D;
    border-radius: 9px;
    font-size: 14px;
    color: #FFFFFF;
    background: #121418;

    &::placeholder {
      color: #71717A;
    }
  }
  .profile-form .profile-grid input:focus {
    outline: none;
    border-color: #FFC107;
    box-shadow: 0 0 0 3px rgba(255, 193, 7, 0.22);
  }
  .profile-form .profile-grid .phone-control {
    border: 1px solid #2E333D;
    border-radius: 9px;
    background: #121418;
    overflow: hidden;
  }
  .profile-form .profile-grid .phone-control:focus-within {
    border-color: #FFC107;
    box-shadow: 0 0 0 3px rgba(255, 193, 7, 0.22);
  }
  .profile-form .profile-grid .phone-control > input[type="tel"] {
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }
  .profile-form h2 {
    color: #FFFFFF;
    margin: 0;
  }
  .profile-divider {
    height: 1px;
    background: #262A33;
    margin: 4px 0;
  }
  .profile-msg {
    padding: 10px 12px;
    border-radius: 8px;
    font-size: 13.5px;
    font-weight: 600;
  }
  .profile-msg.success {
    background: rgba(123, 216, 138, 0.12);
    border: 1px solid rgba(123, 216, 138, 0.35);
    color: #7BD88A;
  }
  .profile-msg.error {
    background: rgba(229, 72, 77, 0.12);
    border: 1px solid rgba(229, 72, 77, 0.35);
    color: #FF8A8A;
  }
  .profile-actions {
    display: flex;
    justify-content: flex-end;
  }
  .profile-actions button {
    border: 0;
    border-radius: 9px;
    padding: 11px 22px;
    background: #FFC107;
    color: #111317;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;

    &:hover:not(:disabled) {
      background: #F5B800;
    }
  }
  .profile-actions button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  @media (max-width: 700px) {
    .profile-grid {
      grid-template-columns: 1fr;
    }
  }
`;
