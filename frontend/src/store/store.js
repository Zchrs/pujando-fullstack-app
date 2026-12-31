import { legacy_createStore as createStore, combineReducers, applyMiddleware, compose } from "redux";
import { auctionsReducer} from "../reducers/propertyReducer";
import { authReducer, authReducerAdmin, authReducerAdvisor  } from "../reducers/authReducer";
import { uxReducer } from "../reducers/uxReducer";
import cartReducer from "../reducers/cartReducer";
const thunk = ({ dispatch, getState }) => (next) => (action) => {
  if (typeof action === "function") return action(dispatch, getState);
  return next(action);
};



const reducers = combineReducers({
  cart: cartReducer,
  auctions: auctionsReducer,
  langUI: uxReducer,
  auth: authReducer,
  authAdmin: authReducerAdmin,
  authAdvisor: authReducerAdvisor,
});

// Combina los enhancers en una sola función utilizando compose
const enhancers = compose(
  applyMiddleware(thunk),
  // applyMiddleware(socketIoMiddleware)
);

// Crea la tienda utilizando createStore y los enhancers combinados
export const store = createStore(
  reducers,
  enhancers
);

