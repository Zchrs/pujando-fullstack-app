import { types } from "../types/types";

const auctionsInitiaState = {
  auctionsInfo: [],
  selectedProperty: [],
  removeAuctions: [],
  filtered: [],
  likes: {},
};

export const auctionsReducer = (state = auctionsInitiaState, action) => {
  switch (action.type) {
    case types.propertyView:
      return {
        ...state,
        auctionsInfo: action.payload,
      };

    case types.auctionsViewedFinish:
      return {
        ...state,
        auctionsInfo: action.payload,
      };

    case types.REMOVE_PROPERTY:
      return {
        ...state,
        removeAuctions: action.payload,
      };

    case types.SELECTED_PROPERTY:
      return {
        ...state,
        selectedProperty: action.payload,
      };

    case types.SET_LIKES:
      return {
        ...state,
        likes: {
          ...state.likes,
          ...action.payload,
        },
      };

    case types.setFilteredAuctions:
      return {
        ...state,
        filtered: action.payload,
      };

    default:
      return state;
  }
};
