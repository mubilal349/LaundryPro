import { fulfillmentOtpService } from "../services/fulfillmentOtpService.js";

const getErrorStatus = (message = "") => {
  if (message === "Fulfillment not found.") {
    return 404;
  }

  if (
    message.includes("cannot") ||
    message.includes("only") ||
    message.includes("already") ||
    message.includes("expired") ||
    message.includes("Invalid OTP") ||
    message.includes("Maximum") ||
    message.includes("No OTP") ||
    message.includes("verification failed") ||
    message.includes("verification is not available") ||
    message.includes("OTP changed") ||
    message.includes("OTP must be verified")
  ) {
    return 400;
  }

  return 500;
};

// Customer requests or regenerates an OTP.
export const requestFulfillmentOtp = async (req, res) => {
  try {
    const { fulfillmentId } = req.validated.params;

    const result = await fulfillmentOtpService.requestOtp(
      req.user.id,
      fulfillmentId,
    );

    return res.status(200).json({
      success: true,
      message: "Fulfillment OTP generated successfully.",
      data: {
        code: result.code,
        expiresAt: result.expiresAt,
        expiresInSeconds: result.expiresInSeconds,
      },
    });
  } catch (error) {
    return res.status(getErrorStatus(error.message)).json({
      success: false,
      message: error.message || "Failed to generate fulfillment OTP.",
    });
  }
};

// Assigned staff verifies the customer's OTP.
export const verifyFulfillmentOtp = async (req, res) => {
  try {
    const { fulfillmentId } = req.validated.params;
    const { code } = req.validated.body;

    const result = await fulfillmentOtpService.verifyOtp(
      req.user,
      fulfillmentId,
      code,
    );

    return res.status(200).json({
      success: true,
      message: "Fulfillment OTP verified successfully.",
      data: {
        verified: result.verified,
        verifiedAt: result.verifiedAt,
      },
    });
  } catch (error) {
    return res.status(getErrorStatus(error.message)).json({
      success: false,
      message: error.message || "Failed to verify fulfillment OTP.",
    });
  }
};
