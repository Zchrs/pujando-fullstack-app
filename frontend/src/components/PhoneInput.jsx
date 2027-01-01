/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import styled from "styled-components";
import * as Flags from "react-country-flags-select";
import { countryFlag, phoneCountries } from "./phoneCountries";

function matchCountry(value, preferred) {
  const matches = phoneCountries.filter(country => value.startsWith(country.code));
  const longest = Math.max(0, ...matches.map(country => country.code.length));
  const candidates = matches.filter(country => country.code.length === longest);
  return candidates.find(country => country.iso === preferred) || candidates.find(country => country.iso === "US") || candidates[0];
}

export function PhoneInput({ id, name, value = "", onChange, onBlur, onFocus, required, inputRef, placeholder }) {
  const [iso, setIso] = useState("CO");
  const country = phoneCountries.find(item => item.iso === iso) || phoneCountries[0];
  const text = String(value || "");
  useEffect(() => {
    if (!text.startsWith("+")) return;
    const detected = matchCountry(text, iso);
    if (detected && detected.iso !== iso) setIso(detected.iso);
  }, [text, iso]);
  const local = text.startsWith(country.code) ? text.slice(country.code.length).trimStart() : text.replace(/^\+/, "");
  function emit(next) { onChange?.({ target: { id, name, value: next } }); }
  function selectCountry(e) {
    const next = phoneCountries.find(item => item.iso === e.target.value);
    if (!next) return;
    setIso(next.iso);
    emit(local.trim() ? next.code + local.replace(/\D/g, "") : "");
  }
  function changeNumber(e) {
    const raw = e.target.value;
    if (raw.startsWith("+")) {
      const detected = matchCountry(raw, iso);
      if (detected) {
        setIso(detected.iso);
        emit(detected.code + raw.slice(detected.code.length).replace(/\D/g, ""));
        return;
      }
    }
    const digits = raw.replace(/\D/g, "");
    emit(digits ? country.code + digits : "");
  }
  const Flag = Flags[country.iso[0] + country.iso[1].toLowerCase()];
  return <PhoneControl className="phone-control">
    <div className="phone-country">
      {Flag ? <Flag width={23} height={16} /> : <span>{countryFlag(country.iso)}</span>}
      <span>{country.code}</span><span aria-hidden="true">▾</span>
      <select aria-label="País y prefijo telefónico" value={iso} onChange={selectCountry}>
        {phoneCountries.map(item => <option key={item.iso} value={item.iso}>
          {countryFlag(item.iso)} {item.name} ({item.code})
        </option>)}
      </select>
    </div>
    <input ref={inputRef} id={id} name={name} type="tel" inputMode="tel" autoComplete="tel-national"
      placeholder={placeholder || "Número de teléfono"} value={local} required={required}
      onChange={changeNumber} onBlur={onBlur} onFocus={onFocus} />
  </PhoneControl>;
}

const PhoneControl = styled.div`
  display: flex;
  align-items: stretch;
  width: 100%;
  min-width: 0;

  .phone-country {
    position: relative;
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 0 10px;
    flex-shrink: 0;
    color: #FFC400;
    background: #1B1B21;
    border-right: 1px solid #2C2C35;
    cursor: pointer;
    font-size: 14px;
    user-select: none;
  }

  .phone-country select {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }

  .phone-country:focus-within {
    outline: 2px solid #FFC400;
    outline-offset: -2px;
  }

  > input[type="tel"] {
    flex: 1;
    min-width: 0;
    width: 0;
    border: 0;
    border-radius: 0;
    outline: none;
    background: transparent;
    color: inherit;
  }
`;
