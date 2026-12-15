import {render} from "solid-js/web";
import {VendorFeedbackForm} from "./components/vendor/VendorFeedbackForm";
import "./index.css";
const id=new URLSearchParams(location.search).get("id")??"";
const token=new URLSearchParams(location.hash.slice(1)).get("token")??sessionStorage.getItem(`feedback:${id}`)??"";
if(token){sessionStorage.setItem(`feedback:${id}`,token);history.replaceState(null,"",location.pathname+location.search);}
render(()=> <div class="mx-auto min-h-screen max-w-2xl bg-wedding-surface p-4 text-wedding-text sm:p-8"><a class="mb-4 inline-flex min-h-11 items-center underline" href="/workspace/vendor-conversations.html">Your vendor conversations</a><VendorFeedbackForm id={id} token={token}/></div>,document.getElementById("root")!);
