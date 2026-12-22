import time

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client
)


class SchedulerAuthenticationError(Exception):

    pass


class SchedulerAuthentication:

    def __init__(self, email, password):

        self.auth_client = get_supabase_client()

        try:

            response = (
                self.auth_client.auth.sign_in_with_password({
                    "email": email,
                    "password": password
                })
            )

            if response.session is None:

                raise SchedulerAuthenticationError(
                    "Unable to establish scheduler session"
                )

            self.session = response.session

            self.user_id = str(response.user.id)

        except Exception:

            raise SchedulerAuthenticationError(
                "Scheduler authentication failed"
            ) from None

        # Verify initial Government authorization

        self.get_client()

        print("Scheduler authentication successful.")


    def refresh_session(self):

        try:

            response = self.auth_client.auth.refresh_session(
                self.session.refresh_token
            )

            if response.session is None:

                raise SchedulerAuthenticationError(
                    "Session renewal failed"
                )

            if (
                response.user is None
                or str(response.user.id) != self.user_id
            ):

                raise SchedulerAuthenticationError(
                    "Session identity mismatch"
                )

            self.session = response.session

            print("Scheduler session renewed successfully.")

        except Exception:

            raise SchedulerAuthenticationError(
                "Session renewal failed. Restart scheduler."
            ) from None


    def get_client(self):

        try:

            # Retrieve the latest locally maintained session

            current_session = (
                self.auth_client.auth.get_session()
            )

            if current_session is None:

                raise SchedulerAuthenticationError(
                    "Scheduler session unavailable"
                )

            self.session = current_session

            if str(self.session.user.id) != self.user_id:

                raise SchedulerAuthenticationError(
                    "Session identity mismatch"
                )

            # Check token expiry

            expires_at = self.session.expires_at

            if expires_at is None:

                raise SchedulerAuthenticationError(
                    "Session expiry information unavailable"
                )

            remaining_seconds = (
                expires_at - time.time()
            )

            # Refresh before token expiry

            if remaining_seconds <= 120:

                print("Session nearing expiry. Renewing...")

                self.refresh_session()

            # Create authenticated database client

            client = get_authenticated_client(
                self.session.access_token
            )

            # Recheck Government authorization

            approved = client.rpc(
                "is_approved_government"
            ).execute().data

            if approved is not True:

                raise SchedulerAuthenticationError(
                    "Government authorization revoked or unavailable"
                )

            return client

        except SchedulerAuthenticationError:

            raise

        except Exception:

            raise SchedulerAuthenticationError(
                "Unable to validate scheduler authentication"
            ) from None