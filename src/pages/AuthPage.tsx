import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getPostLoginRoute } from '../utils/commerce';

export const AuthPage: React.FC = () => {
  const { signInWithGoogle, signOutUser, navigate, firebaseUser, effectiveRole } = useStore();

  const handleGoogleSignIn = async () => {
    const result = await signInWithGoogle();
    if (result.ok) {
      navigate(getPostLoginRoute(result.role));
    }
  };

  return (
    <main className="max-w-lg mx-auto px-4 sm:px-6 py-16">
      <div className="bg-white border border-[#DCE8E0] rounded-2xl p-8 sm:p-10 text-center space-y-6">
        <div>
          <p className="font-display text-xl font-bold text-[#14532D]">Green Mart</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2617] mt-2">
            {firebaseUser ? 'You are signed in' : 'Sign in or create account'}
          </h1>
          <p className="text-sm text-[#4A6353] mt-2 leading-relaxed">
            {firebaseUser
              ? `Signed in as ${firebaseUser.email} (${effectiveRole === 'admin' ? 'Administrator' : 'Customer'}).`
              : 'Access your saved delivery addresses, permanent wishlist, order history, payment receipts, and product reviews.'}
          </p>
        </div>

        {firebaseUser ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => navigate(getPostLoginRoute(effectiveRole))}
              className="w-full py-3 px-5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] transition-colors cursor-pointer"
            >
              {effectiveRole === 'admin' ? 'Open Admin Dashboard' : 'Open Customer Account'}
            </button>
            <button
              type="button"
              onClick={signOutUser}
              className="w-full py-2.5 px-5 border border-[#CEDFD3] text-[#14532D] text-sm font-medium rounded-lg hover:bg-[#F0FDF4] cursor-pointer"
            >
              Sign out
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] transition-colors cursor-pointer"
          >
            Continue with Google
          </button>
        )}

        <div className="flex items-start gap-2.5 text-left text-xs text-[#4A6353] bg-[#F8FCF9] border border-[#E1EBE4] rounded-lg p-3.5">
          <ShieldCheck className="w-4 h-4 text-[#218838] shrink-0 mt-0.5" />
          <span>
            Green Mart uses verified Google sign-in for both new and returning accounts. Passwords and recovery are managed securely by Google. Customers redirect to their account dashboard; store administrators redirect to the admin dashboard.
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate('shop')}
          className="text-sm font-medium text-[#218838] hover:underline cursor-pointer"
        >
          Continue browsing as guest →
        </button>
      </div>
    </main>
  );
};
