/* eslint-disable react/prop-types */
import styled from "styled-components";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

export const SearchBar = ({ placeholder = "Buscar subastas, productos..." }) => {
  const [value, setValue] = useState("");
  const navigate = useNavigate();
  const submit = (e) => {
    e.preventDefault();
    const q = value.trim();
    navigate(q ? `/auctions?q=${encodeURIComponent(q)}` : "/auctions");
  };
  return (
    <Form onSubmit={submit}>
      <span className="si">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </span>
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} />
    </Form>
  );
};

const Form = styled.form`
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--pj-gray-light);
  border: 1px solid var(--pj-border);
  border-radius: 10px;
  padding: 0 12px;
  height: 42px;
  .si { color: var(--pj-gray); display: flex; }
  input { border: none; background: transparent; outline: none; width: 100%; font-size: 14px; color: var(--pj-black); }
  &:focus-within { border-color: var(--pj-yellow); background: var(--pj-white); }
`;
